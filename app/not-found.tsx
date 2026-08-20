import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="text-center">
        <p className="eyebrow">404</p>
        <h1 className="h-serif mt-3 text-4xl">This page is not on the record</h1>
        <p className="mx-auto mt-4 max-w-md text-navy-600">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-primary">
            Back to the home page
          </Link>
          <Link href="/contact" className="btn-outline">
            Contact us
          </Link>
        </div>
      </div>
    </div>
  );
}
