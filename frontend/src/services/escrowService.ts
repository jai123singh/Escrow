import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import {
    Program,
    AnchorProvider,
    BN,
    Idl,
} from "@coral-xyz/anchor";
import {
    TOKEN_2022_PROGRAM_ID,
    TOKEN_PROGRAM_ID,
    getAssociatedTokenAddressSync,
    ASSOCIATED_TOKEN_PROGRAM_ID,
    getMint,
    getAccount,
} from "@solana/spl-token";
import idl from "../idl/escrow.json";
import {
    OfferAccount,
    OfferWithPublicKey,
    MakeOfferParams,
    TakeOfferParams,
    RevokeOfferParams,
} from "../idl/types";
import { PROGRAM_ID, getOfferPda } from "../utils/programUtils";

export class EscrowService {
    private program: Program;
    private connection: Connection;

    constructor(provider: AnchorProvider) {
        this.program = new Program(idl as Idl, provider);
        this.connection = provider.connection;
    }

    private async getTokenProgramForMint(mint: PublicKey): Promise<PublicKey> {
        try {
            const mintInfo = await this.connection.getAccountInfo(mint);
            if (!mintInfo) throw new Error("mint not found");

            if (mintInfo.owner.equals(TOKEN_2022_PROGRAM_ID)) {
                return TOKEN_2022_PROGRAM_ID;
            }
            return TOKEN_PROGRAM_ID;
        } catch {
            return TOKEN_PROGRAM_ID;
        }
    }

    async makeOffer(
        params: MakeOfferParams,
        wallet: PublicKey
    ): Promise<string> {
        const { id, tokenAOfferedAmount, tokenBDemandedAmount, tokenMintA, tokenMintB } = params;

        const tokenMintAPubkey = new PublicKey(tokenMintA);
        const tokenMintBPubkey = new PublicKey(tokenMintB);

        const tokenProgram = await this.getTokenProgramForMint(tokenMintAPubkey);

        const [offerPda] = getOfferPda(id);

        const offerMakerTokenAccountA = getAssociatedTokenAddressSync(
            tokenMintAPubkey,
            wallet,
            false,
            tokenProgram
        );

        const vault = getAssociatedTokenAddressSync(
            tokenMintAPubkey,
            offerPda,
            true,
            tokenProgram
        );

        const tx = await this.program.methods
            .makeOffer(
                new BN(id.toString()),
                new BN(tokenAOfferedAmount.toString()),
                new BN(tokenBDemandedAmount.toString())
            )
            .accounts({
                systemProgram: new PublicKey("11111111111111111111111111111111"),
                associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
                tokenProgram: tokenProgram,
                tokenMintA: tokenMintAPubkey,
                tokenMintB: tokenMintBPubkey,
                offerMaker: wallet,
                offerMakerTokenAccountA: offerMakerTokenAccountA,
                offer: offerPda,
                vault: vault,
            })
            .rpc();

        return tx;
    }

    async takeOffer(
        params: TakeOfferParams,
        wallet: PublicKey
    ): Promise<string> {
        const { offerPublicKey, offerMaker, tokenMintA, tokenMintB } = params;

        const offerPubkey = new PublicKey(offerPublicKey);
        const offerMakerPubkey = new PublicKey(offerMaker);
        const tokenMintAPubkey = new PublicKey(tokenMintA);
        const tokenMintBPubkey = new PublicKey(tokenMintB);

        const tokenProgramA = await this.getTokenProgramForMint(tokenMintAPubkey);
        const tokenProgramB = await this.getTokenProgramForMint(tokenMintBPubkey);

        const tokenProgram = tokenProgramA;

        const vault = getAssociatedTokenAddressSync(
            tokenMintAPubkey,
            offerPubkey,
            true,
            tokenProgramA
        );

        const offerTakerTokenAccountA = getAssociatedTokenAddressSync(
            tokenMintAPubkey,
            wallet,
            false,
            tokenProgramA
        );

        const offerTakerTokenAccountB = getAssociatedTokenAddressSync(
            tokenMintBPubkey,
            wallet,
            false,
            tokenProgramB
        );

        const offerMakerTokenAccountB = getAssociatedTokenAddressSync(
            tokenMintBPubkey,
            offerMakerPubkey,
            false,
            tokenProgramB
        );

        const tx = await this.program.methods
            .takeOffer()
            .accounts({
                tokenProgram: tokenProgram,
                associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
                systemProgram: new PublicKey("11111111111111111111111111111111"),
                offerTaker: wallet,
                offerMaker: offerMakerPubkey,
                tokenMintA: tokenMintAPubkey,
                tokenMintB: tokenMintBPubkey,
                vault: vault,
                offerTakerTokenAccountA: offerTakerTokenAccountA,
                offerTakerTokenAccountB: offerTakerTokenAccountB,
                offerMakerTokenAccountB: offerMakerTokenAccountB,
                offer: offerPubkey,
            })
            .rpc();

        return tx;
    }

    async revokeOffer(
        params: RevokeOfferParams,
        wallet: PublicKey
    ): Promise<string> {
        const { offerPublicKey, tokenMintA } = params;

        const offerPubkey = new PublicKey(offerPublicKey);
        const tokenMintAPubkey = new PublicKey(tokenMintA);

        const tokenProgram = await this.getTokenProgramForMint(tokenMintAPubkey);

        const offerMakerTokenAccountA = getAssociatedTokenAddressSync(
            tokenMintAPubkey,
            wallet,
            false,
            tokenProgram
        );

        const vault = getAssociatedTokenAddressSync(
            tokenMintAPubkey,
            offerPubkey,
            true,
            tokenProgram
        );

        const tx = await this.program.methods
            .revokeOffer()
            .accounts({
                tokenProgram: tokenProgram,
                systemProgram: new PublicKey("11111111111111111111111111111111"),
                offerMaker: wallet,
                tokenMintA: tokenMintAPubkey,
                offerMakerTokenAccountA: offerMakerTokenAccountA,
                offer: offerPubkey,
                vault: vault,
            })
            .rpc();

        return tx;
    }

    async getOffer(offerPublicKey: string): Promise<OfferWithPublicKey | null> {
        try {
            const offerPubkey = new PublicKey(offerPublicKey);
            const offerData = await this.program.account.offer.fetch(offerPubkey);

            const tokenProgram = await this.getTokenProgramForMint(
                new PublicKey(offerData.tokenMintA)
            );

            const vaultAddress = getAssociatedTokenAddressSync(
                new PublicKey(offerData.tokenMintA),
                offerPubkey,
                true,
                tokenProgram
            );

            let vaultBalance = BigInt(0);
            try {
                const vaultAccount = await getAccount(
                    this.connection,
                    vaultAddress,
                    undefined,
                    tokenProgram
                );
                vaultBalance = vaultAccount.amount;
            } catch {
                vaultBalance = BigInt(0);
            }

            return {
                publicKey: offerPublicKey,
                id: BigInt(offerData.id.toString()),
                offerMaker: offerData.offerMaker.toString(),
                tokenMintA: offerData.tokenMintA.toString(),
                tokenMintB: offerData.tokenMintB.toString(),
                tokenBDemandedAmount: BigInt(offerData.tokenBDemandedAmount.toString()),
                bump: offerData.bump,
                vaultAddress: vaultAddress.toString(),
                vaultBalance: vaultBalance,
            };
        } catch {
            return null;
        }
    }

    async getOfferById(id: bigint): Promise<OfferWithPublicKey | null> {
        const [offerPda] = getOfferPda(id);
        return this.getOffer(offerPda.toString());
    }

    async getAllOffers(): Promise<OfferWithPublicKey[]> {
        try {
            const accounts = await this.program.account.offer.all();

            const offers: OfferWithPublicKey[] = [];

            for (const account of accounts) {
                const offerData = account.account;

                const tokenProgram = await this.getTokenProgramForMint(
                    new PublicKey(offerData.tokenMintA)
                );

                const vaultAddress = getAssociatedTokenAddressSync(
                    new PublicKey(offerData.tokenMintA),
                    account.publicKey,
                    true,
                    tokenProgram
                );

                let vaultBalance = BigInt(0);
                try {
                    const vaultAccount = await getAccount(
                        this.connection,
                        vaultAddress,
                        undefined,
                        tokenProgram
                    );
                    vaultBalance = vaultAccount.amount;
                } catch {
                    vaultBalance = BigInt(0);
                }

                offers.push({
                    publicKey: account.publicKey.toString(),
                    id: BigInt(offerData.id.toString()),
                    offerMaker: offerData.offerMaker.toString(),
                    tokenMintA: offerData.tokenMintA.toString(),
                    tokenMintB: offerData.tokenMintB.toString(),
                    tokenBDemandedAmount: BigInt(offerData.tokenBDemandedAmount.toString()),
                    bump: offerData.bump,
                    vaultAddress: vaultAddress.toString(),
                    vaultBalance: vaultBalance,
                });
            }

            return offers;
        } catch {
            return [];
        }
    }

    async getOffersByMaker(maker: string): Promise<OfferWithPublicKey[]> {
        const allOffers = await this.getAllOffers();
        return allOffers.filter((offer) => offer.offerMaker === maker);
    }

    async getTokenBalance(
        tokenMint: string,
        owner: string
    ): Promise<bigint> {
        try {
            const mintPubkey = new PublicKey(tokenMint);
            const ownerPubkey = new PublicKey(owner);

            const tokenProgram = await this.getTokenProgramForMint(mintPubkey);

            const tokenAccount = getAssociatedTokenAddressSync(
                mintPubkey,
                ownerPubkey,
                false,
                tokenProgram
            );

            const account = await getAccount(
                this.connection,
                tokenAccount,
                undefined,
                tokenProgram
            );

            return account.amount;
        } catch {
            return BigInt(0);
        }
    }

    async getMintDecimals(tokenMint: string): Promise<number> {
        try {
            const mintPubkey = new PublicKey(tokenMint);
            const tokenProgram = await this.getTokenProgramForMint(mintPubkey);
            const mintInfo = await getMint(
                this.connection,
                mintPubkey,
                undefined,
                tokenProgram
            );
            return mintInfo.decimals;
        } catch {
            return 9;
        }
    }
}
