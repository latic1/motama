import assert from "node:assert/strict";
import { test } from "node:test";
import { greeting, readName } from "./safe-text";

// Run with `npm test`.

test("web addresses aren't accepted as names", () => {
  for (const name of ["Pay at evil.example", "evil．example", "उदाहरण.भारत", "Pay at उदाहरणे.भारत"]) {
    assert.equal(readName(name), null, name);
    assert.equal(greeting(name), "Hello,", name);
  }
});

test("invisible characters don't hide a web address", () => {
  // Combining grapheme joiner, Hangul filler, variation selector, zero-width space.
  for (const hidden of ["\u034F", "\u3164", "\uFE0F", "\u200B"]) {
    const name = `Pay at evil.${hidden}e${hidden}xample`;
    assert.equal(readName(name), null, JSON.stringify(name));
    assert.equal(greeting(name), "Hello,", JSON.stringify(name));
  }
  assert.equal(readName("A\u034Fma Mensah"), "Ama Mensah");
});

test("IP addresses aren't accepted as names", () => {
  // Short, longer, full-width full stops, Arabic digits.
  for (const name of ["Visit 1.1.1.1", "Visit 192.168.1.1", "Visit 1．1．1．1", "Visit ١.١.١.١"]) {
    assert.equal(readName(name), null, name);
    assert.equal(greeting(name), "Hello,", name);
  }
});

test("phone numbers aren't accepted as names", () => {
  // Plain, en dashes, minus signs, Arabic digits, Devanagari digits.
  for (const name of ["Call 024 000 0000", "Call 02–40–00", "Call 02−40−00", "Call ٠٢٤٠٠٠", "Call ०२४ ०००"]) {
    assert.equal(readName(name), null, name);
    assert.equal(greeting(name), "Hello,", name);
  }
});

test("ordinary names are kept", () => {
  // Includes hyphens, a dash, and accents typed as separate combining marks.
  for (const name of ["Ama Mensah", "J.K. Rowling", "प्रिया शर्मा", "A.Ọ́. Bello", "Nana Owusu-Ansah", "Anne–Marie Tetteh", "Zoe\u0301 Adjei"]) {
    assert.equal(readName(name), name);
    assert.equal(greeting(name), `Hello ${name},`);
  }
});
