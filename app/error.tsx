"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <section className="not-found-section"><div className="container not-found-card"><span className="not-found-code">Oops</span><h1>Something didn’t load correctly.</h1><p>Please try again. Your inquiry details are not stored by this website.</p><div className="error-actions"><button className="button button-dark" onClick={() => reset()}>Try again <Icon name="arrow-right" size={16}/></button><Link className="button button-outline" href="/">Go home</Link></div></div></section>;
}
