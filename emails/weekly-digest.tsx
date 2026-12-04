import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { Digest } from "../src/lib/digest";

export function WeeklyDigest({
  digest,
  mode,
}: {
  digest: Digest;
  mode: "broadcast" | "test";
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{digest.preview}</Preview>
      <Body style={{ backgroundColor: "#f4f1e8", margin: 0, fontFamily: "Arial, Helvetica, sans-serif" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", padding: "28px 20px 40px" }}>
          <Text style={{ fontSize: "13px", letterSpacing: "0.14em", textTransform: "uppercase", margin: "0 0 8px" }}>
            ProTh!nk
          </Text>
          <Heading style={{ fontSize: "28px", lineHeight: "1.15", margin: "0 0 8px", color: "#141414" }}>
            Cheapest protein, this week.
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "1.5", color: "#141414", margin: "0 0 20px" }}>
            Five foods leading the board. Prices are checked shelf listings, converted with the stored FX table, not a live feed.
          </Text>
          <Section style={{ backgroundColor: "#fffdf8", border: "2px solid #141414", padding: "8px 16px 4px" }}>
            {digest.top.map((item) => (
              <Text key={item.href} style={{ fontSize: "15px", lineHeight: "1.45", margin: "12px 0" }}>
                <Link href={item.href} style={{ color: "#141414", textDecoration: "underline" }}>
                  {item.line}
                </Link>
              </Text>
            ))}
          </Section>
          {digest.categories.length > 0 ? (
            <>
              <Heading as="h2" style={{ fontSize: "18px", margin: "28px 0 8px" }}>
                Best in each category
              </Heading>
              {digest.categories.map((item) => (
                <Text key={item.href} style={{ fontSize: "15px", lineHeight: "1.45", margin: "0 0 8px" }}>
                  <Link href={item.href} style={{ color: "#141414" }}>
                    {item.line}
                  </Link>
                </Text>
              ))}
            </>
          ) : null}
          <Heading as="h2" style={{ fontSize: "18px", margin: "28px 0 8px" }}>
            Price moves
          </Heading>
          {digest.moves.length === 0 ? (
            <Text style={{ fontSize: "15px", lineHeight: "1.5", margin: "0 0 8px" }}>
              No verified price moves on the board. A change shows up here only after a second checked price is stored.
            </Text>
          ) : (
            digest.moves.map((move) => (
              <Text key={move.slug} style={{ fontSize: "15px", lineHeight: "1.5", margin: "0 0 8px" }}>
                <Link href={`${itemHref(move.slug)}`} style={{ color: "#141414" }}>
                  {move.name}
                </Link>{" "}
                at {move.store}: {move.before} → {move.after} ({move.percent > 0 ? "+" : ""}
                {move.percent.toFixed(0)}%).
              </Text>
            ))
          )}
          <Heading as="h2" style={{ fontSize: "18px", margin: "28px 0 8px" }}>
            One meal-prep idea
          </Heading>
          <Text style={{ fontSize: "15px", lineHeight: "1.5", margin: "0 0 16px" }}>{digest.meal}</Text>
          <Hr style={{ borderColor: "#141414", margin: "20px 0" }} />
          <Text style={{ fontSize: "15px", lineHeight: "1.5", margin: "0 0 16px" }}>
            {digest.sponsorHref ? (
              <Link href={digest.sponsorHref} style={{ color: "#141414" }}>
                {digest.sponsorLine}
              </Link>
            ) : (
              digest.sponsorLine
            )}
          </Text>
          <Text style={{ fontSize: "13px", lineHeight: "1.5", color: "#5e5a52" }}>
            <Link href={`${process.env.NEXT_PUBLIC_SITE_URL || "https://getprothink.com"}`} style={{ color: "#5e5a52" }}>
              Open the full board
            </Link>
            {" · "}
            {mode === "broadcast" ? (
              <Link href="https://getprothink.com/unsubscribe-placeholder" style={{ color: "#5e5a52" }}>
                Unsubscribe
              </Link>
            ) : (
              "Test send. The live broadcast adds Resend's unsubscribe link."
            )}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

function itemHref(slug: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://getprothink.com").replace(/\/$/, "");
  return `${base}/food/${slug}`;
}
