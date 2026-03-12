import axios from "axios";

// Free exchange rate API (you can replace with paid service for production)
const EXCHANGE_RATE_API = "https://api.exchangerate-api.com/v4/latest/USD";

export async function getExchangeRates() {
  try {
    const response = await axios.get(EXCHANGE_RATE_API);
    return response.data.rates;
  } catch (error) {
    console.error("Exchange Rate API Error:", error);
    // Fallback rates (update these periodically)
    return {
      KES: 130.5, // 1 USD = 130.5 KES (approximate)
      EUR: 0.92,
      GBP: 0.79,
    };
  }
}

export async function convertToKES(amount, fromCurrency = "USD") {
  if (fromCurrency === "KES") return amount;
  
  const rates = await getExchangeRates();
  const usdAmount = fromCurrency === "USD" ? amount : amount / rates[fromCurrency];
  return usdAmount * rates.KES;
}

export async function formatForeignTransaction(amount, currency = "USD") {
  if (currency === "KES") {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES",
      minimumFractionDigits: 2,
    }).format(amount);
  }

  const kesAmount = await convertToKES(amount, currency);
  const originalFormat = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount);

  return `${originalFormat} (~${new Intl.NumberFormat("en-KE", {
    style: "currency", 
    currency: "KES",
    minimumFractionDigits: 0,
  }).format(kesAmount)})`;
}
