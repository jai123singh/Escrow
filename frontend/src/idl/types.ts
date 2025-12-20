export type Escrow = {
    address: string;
    metadata: {
        name: string;
        version: string;
        spec: string;
        description: string;
    };
    instructions: Array<{
        name: string;
        discriminator: number[];
        accounts: Array<{
            name: string;
            writable?: boolean;
            signer?: boolean;
            address?: string;
            pda?: {
                seeds: Array<{ kind: string; value?: number[]; path?: string }>;
            };
        }>;
        args: Array<{ name: string; type: string }>;
    }>;
    accounts: Array<{
        name: string;
        discriminator: number[];
    }>;
    errors: Array<{
        code: number;
        name: string;
        msg: string;
    }>;
    types: Array<{
        name: string;
        type: {
            kind: string;
            fields: Array<{ name: string; type: string }>;
        };
    }>;
};

export interface OfferAccount {
    id: bigint;
    offerMaker: string;
    tokenMintA: string;
    tokenMintB: string;
    tokenBDemandedAmount: bigint;
    bump: number;
}

export interface OfferWithPublicKey extends OfferAccount {
    publicKey: string;
    vaultAddress: string;
    vaultBalance: bigint;
}

export interface MakeOfferParams {
    id: bigint;
    tokenAOfferedAmount: bigint;
    tokenBDemandedAmount: bigint;
    tokenMintA: string;
    tokenMintB: string;
}

export interface TakeOfferParams {
    offerId: bigint;
    offerPublicKey: string;
    offerMaker: string;
    tokenMintA: string;
    tokenMintB: string;
}

export interface RevokeOfferParams {
    offerId: bigint;
    offerPublicKey: string;
    tokenMintA: string;
}
