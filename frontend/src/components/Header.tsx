import { FC } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

export const Header: FC = () => {
    return (
        <header className="header">
            <div className="container header-content">
                <div className="logo">
                    <div className="logo-icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                    Escrow
                </div>

                <div className="network-badge">devnet</div>

                <WalletMultiButton />
            </div>
        </header>
    );
};
