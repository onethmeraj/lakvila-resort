import Link from "next/link";

export default function NotFound() {
  return (
    <main className="lost">
      <h1>this path ends here.</h1>
      <p>The page you were looking for has moved or never existed.</p>
      <Link href="/" className="btn">Back to the house</Link>
    </main>
  );
}
