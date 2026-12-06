import {createHmac} from "node:crypto";
import {describe, expect, it} from "vitest";

import {bridgeHeaders} from "./oauthBridge";

describe("bridgeHeaders", () => {
    it("d94-query 와 같은 형식으로 서명한다 (bridge:ts.body)", () => {
        const body = JSON.stringify({provider: "GOOGLE", providerUserId: "1"});
        const h = bridgeHeaders(body, "s3cret", 1_700_000_000_123);
        expect(h["X-OAuth-Bridge-Timestamp"]).toBe("1700000000");
        expect(h["X-OAuth-Bridge-Signature"])
            .toBe(createHmac("sha256", "s3cret").update(`bridge:1700000000.${body}`).digest("hex"));
    });
});
