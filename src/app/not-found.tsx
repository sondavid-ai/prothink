import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold">That food is not on the board.</h1>
      <Link href="/" className="mt-4 inline-block border-2 border-ink bg-lime px-3 py-2 font-semibold">
        Back to the ranking
      </Link>
    </div>
  );
}
