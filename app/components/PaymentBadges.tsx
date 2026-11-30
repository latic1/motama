import Image from "next/image";

// Payment methods we accept, shown as their card-style icons (38×24).
const methods = [
  { name: "Visa", file: "visa" },
  { name: "Mastercard", file: "mastercard" },
  { name: "American Express", file: "amex" },
  { name: "PayPal", file: "paypal" },
  { name: "Apple Pay", file: "apple-pay" },
  { name: "Amazon Pay", file: "amazon-pay" },
];

export function PaymentBadges() {
  return (
    <ul className="flex flex-wrap items-center gap-1.5" aria-label="Accepted payment methods">
      {methods.map((m) => (
        <li key={m.file}>
          <Image
            src={`/images/payments/${m.file}.svg`}
            alt={m.name}
            width={38}
            height={24}
            className="block h-6 w-[38px]"
          />
        </li>
      ))}
    </ul>
  );
}
