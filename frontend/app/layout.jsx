import "./globals.css";

export const metadata = {
  title: "TradeMindAI — AI-Powered Stock Analysis",
  description: "ML-powered NSE stock signal engine combining Random Forest, LSTM, and FinBERT sentiment analysis",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
