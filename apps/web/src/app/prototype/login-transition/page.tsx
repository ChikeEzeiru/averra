import type { Metadata } from "next";
import { Newsreader } from "next/font/google";
import { notFound } from "next/navigation";
import { LoginTransitionPrototype } from "@/components/application/prototype/login-transition";

export const metadata: Metadata = {
    title: "Prototype: login transition · Averra",
};

// The testimonial's serif (Figma "App Login/Signup Shell alt", 256:13632). Loaded here only, for the prototype.
const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], weight: ["600"], display: "swap" });

/** Dev-only playground for the login → app transition. Never served in production. */
export default function LoginTransitionPage() {
    if (process.env.NODE_ENV === "production") notFound();
    return (
        <div className={newsreader.variable}>
            <LoginTransitionPrototype />
        </div>
    );
}
