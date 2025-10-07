"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    router.push(`/products?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="hidden items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-sm text-zinc-600 transition focus-within:border-zinc-400 lg:flex">
      <span className="text-zinc-400">Search</span>
      <input
        className="w-32 bg-transparent outline-none"
        placeholder="Products"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
    </form>
  );
}
