export type TokenProgram = "spl-token" | "token-2022";

export interface Token {
    symbol: string;
    name: string;
    mint: string;
    decimals: number;
    logoUrl: string;
    tokenProgram: TokenProgram;
}

export const DEVNET_TOKENS: Token[] = [
    {
        symbol: "SOL",
        name: "Wrapped SOL",
        mint: "So11111111111111111111111111111111111111112",
        decimals: 9,
        logoUrl: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png",
        tokenProgram: "spl-token",
    },
    {
        symbol: "USDC",
        name: "USD Coin",
        mint: "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
        decimals: 6,
        logoUrl: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png",
        tokenProgram: "spl-token",
    },
    {
        symbol: "USDT",
        name: "Tether USD",
        mint: "EJwZgeZrdC8TXTQbQBoL6bfuAnFUUy1PVCMB4DYPzVaS",
        decimals: 6,
        logoUrl: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.svg",
        tokenProgram: "spl-token",
    },
];

export function getTokenByMint(mint: string): Token | undefined {
    return DEVNET_TOKENS.find((t) => t.mint === mint);
}

export function getTokenBySymbol(symbol: string): Token | undefined {
    return DEVNET_TOKENS.find((t) => t.symbol === symbol);
}

export function getListTokenProgram(): TokenProgram {
    return DEVNET_TOKENS[0]?.tokenProgram || "spl-token";
}
