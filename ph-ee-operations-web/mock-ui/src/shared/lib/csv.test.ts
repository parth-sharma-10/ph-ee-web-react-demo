import { describe, it, expect } from "vitest"
import { z } from "zod"
import { parseCsvWithSchema } from "./csv"

const beneficiarySchema = z.object({
  payeeIdentity: z.string().min(1),
  paymentModality: z.string().min(1),
  amount: z.coerce.number().positive(),
  currency: z.string().length(3),
})

function makeFile(content: string, name = "test.csv"): File {
  return new File([content], name, { type: "text/csv" })
}

describe("parseCsvWithSchema", () => {
  it("returns rows when every line is valid", async () => {
    const csv = [
      "payeeIdentity,paymentModality,amount,currency",
      "ALICE,BANK,100,USD",
      "BOB,WALLET,250,USD",
    ].join("\n")
    const result = await parseCsvWithSchema(makeFile(csv), beneficiarySchema)
    expect(result.errors).toHaveLength(0)
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0].amount).toBe(100)
    expect(result.totalRows).toBe(2)
  })

  it("collects errors with row indices accounting for the header", async () => {
    const csv = [
      "payeeIdentity,paymentModality,amount,currency",
      "ALICE,BANK,100,USD",
      ",WALLET,250,USD",         // row 3 — empty identity
      "BOB,WALLET,-10,USD",      // row 4 — non-positive amount
    ].join("\n")
    const result = await parseCsvWithSchema(makeFile(csv), beneficiarySchema)
    expect(result.rows).toHaveLength(1)
    expect(result.errors).toHaveLength(2)
    expect(result.errors[0].rowIndex).toBe(3)
    expect(result.errors[1].rowIndex).toBe(4)
  })

  it("trims header whitespace so 'foo, bar' parses cleanly", async () => {
    const csv = [
      "payeeIdentity, paymentModality, amount, currency",
      "ALICE,BANK,100,USD",
    ].join("\n")
    const result = await parseCsvWithSchema(makeFile(csv), beneficiarySchema)
    expect(result.errors).toHaveLength(0)
    expect(result.rows).toHaveLength(1)
  })
})
