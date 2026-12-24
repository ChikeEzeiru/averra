import type { ReactNode } from "react";

/** Terms line pinned to the bottom of the auth form side, plus any page-specific notes. */
export const LegalNote = ({ children }: { children?: ReactNode }) => (
    <div className="flex flex-col gap-4 p-2 text-xs text-neutral-600">
        <p>
            By continuing, you confirm that you&rsquo;ve agreed to Averra&rsquo;s{" "}
            <a href="#" className="underline underline-offset-2 hover:text-neutral-800">
                Terms of Service
            </a>{" "}
            and{" "}
            <a href="#" className="underline underline-offset-2 hover:text-neutral-800">
                Privacy Policy
            </a>
            .
        </p>
        {children}
    </div>
);
