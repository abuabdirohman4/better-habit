import Script from "next/script";

// Umami self-host; id website bukan rahasia.
export default function UmamiScript() {
  return (
    <Script
      src="https://umami.abuabdirohman.com/script.js"
      data-website-id="44d61daa-dee3-4b50-8166-a35e27a40546"
      data-domains="better-habit.vercel.app"
      strategy="afterInteractive"
    />
  );
}
