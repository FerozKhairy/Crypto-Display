// Coin Lists & Settings
const coins = ["BTC-USD", "ETH-USD", "LTC-USD", "ADA-USD", "DOGE-USD", "SOL-USD", "XRP-USD",
    "DOT-USD", "BCH-USD", "LINK-USD", "MATIC-USD", "SHIB-USD", "MKR-USD", "ATOM-USD",
    "AVAX-USD", "UNI-USD", "XLM-USD", "ETC-USD", "FIL-USD", "ICP-USD"];

const marketCapCoinId = [
    { id: "btc-mc", geckoId: "bitcoin" }, { id: "eth-mc", geckoId: "ethereum" },
    { id: "ltc-mc", geckoId: "litecoin" }, { id: "ada-mc", geckoId: "cardano" },
    { id: "doge-mc", geckoId: "dogecoin" }, { id: "sol-mc", geckoId: "solana" },
    { id: "xrp-mc", geckoId: "ripple" }, { id: "dot-mc", geckoId: "polkadot" },
    { id: "bch-mc", geckoId: "bitcoin-cash" }, { id: "link-mc", geckoId: "chainlink" },
    { id: "matic-mc", geckoId: "matic-network" }, { id: "shib-mc", geckoId: "shiba-inu" },
    { id: "mkr-mc", geckoId: "maker" }, { id: "atom-mc", geckoId: "cosmos" },
    { id: "avax-mc", geckoId: "avalanche-2" }, { id: "uni-mc", geckoId: "uniswap" },
    { id: "xlm-mc", geckoId: "stellar" }, { id: "etc-mc", geckoId: "ethereum-classic" },
    { id: "fil-mc", geckoId: "filecoin" }, { id: "icp-mc", geckoId: "internet-computer" }
];


// Helper Functions
//////////////////////////

// Format large numbers
function formatNumber(num) {
    if (num >= 1_000_000_000_000) return (num / 1_000_000_000_000).toFixed(2) + "T";
    if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(2) + "B";
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(2) + "M";
    if (num >= 1_000) return (num / 1_000).toFixed(1) + "K";
    return num.toFixed(1);
}

// function to update the icon
function updateCoinIcon(geckoData) {
    const iconElem = document.getElementById("coinIcon");
    if (!iconElem || !geckoData || !geckoData.name) return;

    // Replace spaces with %20 for proper URL encoding
    const iconPath = `./Icon/${encodeURIComponent(geckoData.name)}.png`;

    // Update the src attribute
    iconElem.src = iconPath;

    // Optional alt text
    iconElem.alt = geckoData.name + " Icon";
}

// Set color based on positive/negative value
function setColor(elem, value) {
    if (!elem) return;
    elem.style.color = (value < 0) ? "#F4418B" : "#30E0A1";
}

// Convert string with % to number
function parsePercent(str) {
    return parseFloat(str.replace("%", "")) || 0;
}

//////////////////////////
// Coinbase WebSocket: Live Prices
const ws = new WebSocket('wss://ws-feed.exchange.coinbase.com');
ws.onopen = () => ws.send(JSON.stringify({ type: "subscribe", product_ids: coins, channels: ["ticker"] }));
ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.type === "ticker" && data.price) {
        const coinId = data.product_id.replace("-", "").toLowerCase();
        const elem = document.getElementById(coinId);
        if (elem) elem.innerText = `$${parseFloat(data.price).toFixed(2)}`;
    }
};
ws.onerror = (err) => console.error("WebSocket error:", err);
ws.onclose = () => console.warn("WebSocket closed.");


// Coinbase Stats: Price Change, High/Low, Volume
//////////////////////////
coins.forEach(coin => {
    fetch(`https://api.exchange.coinbase.com/products/${coin}/stats`)
        .then(res => res.json())
        .then(data => {
            const last = parseFloat(data.last), open = parseFloat(data.open);
            const high = parseFloat(data.high), low = parseFloat(data.low);
            const volume = parseFloat(data.volume);

            // Price Change %
            const elem = document.getElementById(`change-${coin}`);
            let change = (!isNaN(last) && !isNaN(open) && open !== 0) ? ((last - open) / open * 100).toFixed(2) : 0;
            if (elem) {
                elem.innerText = change + "%";
                setColor(elem, change);
            }

            // High / Low
            const highLowElem = document.getElementById(`highlow-${coin}`);
            if (highLowElem) highLowElem.innerText = (!isNaN(high) && !isNaN(low)) ? `$${formatNumber(high)} / $${formatNumber(low)}` : "N/A";

            // Volume USD
            const volumeElem = document.getElementById(`volume-${coin}`);
            if (volumeElem) volumeElem.innerText = (!isNaN(volume) && !isNaN(last)) ? `$${formatNumber(volume * last)}` : "N/A";
        })
        .catch(err => console.error(`Error fetching ${coin}:`, err));
});


// CoinGecko Market Cap
//////////////////////////
function updateMarketCap() {
    const ids = marketCapCoinId.map(c => c.geckoId).join(",");
    fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_market_cap=true`)
        .then(res => res.json())
        .then(data => {
            marketCapCoinId.forEach(coin => {
                const mc = data[coin.geckoId]?.usd_market_cap;
                const elem = document.getElementById(coin.id);
                if (elem) elem.innerText = mc ? `$${formatNumber(mc)}` : "N/A";
            });
        })
        .catch(err => console.error("Error fetching market caps:", err));
}
updateMarketCap();
setInterval(updateMarketCap, 3600000);

////////////////////// Pop up Dialog on click of each row ////////////////
// Fetch Coinbase stats
async function getCoinbaseData(coin) {
    try {
        const res = await fetch(`https://api.exchange.coinbase.com/products/${coin}/stats`);
        const data = await res.json();
        const last = parseFloat(data.last);
        const volume = parseFloat(data.volume * data.last);
        return {
            lastPrice: !isNaN(last) ? `$${last.toFixed(2)}` : "N/A",
            volume: !isNaN(volume) ? volume : "N/A"
        };
    } catch (err) {
        console.error("Coinbase fetch error for", coin, err);
        return null;
    }
}

// Fetch CoinGecko stats
async function getCoinGeckoData(geckoId) {
    try {
        const res = await fetch(`https://api.coingecko.com/api/v3/coins/${geckoId}`);
        const data = await res.json();
        return {
            name: data.name || "",
            description: data.description?.en || "N/A",
            category: data.categories?.join(", ") || "N/A",
            rank: data.market_cap_rank || "N/A",
            maxSupply: data.market_data?.max_supply || "N/A",
            marketCap: data.market_data?.market_cap?.usd ? `$${formatNumber(data.market_data.market_cap.usd)}` : "N/A",
            change24h: data.market_data?.price_change_percentage_24h?.toFixed(2) || "0",
            change7d: data.market_data?.price_change_percentage_7d?.toFixed(2) || "0",
            change30d: data.market_data?.price_change_percentage_30d?.toFixed(2) || "0",
            links: {
                homepage: data.links.homepage[0] || "#",
                blockchain: data.links.blockchain_site[0] || "#",
                twitter: data.links.twitter_screen_name ? `https://twitter.com/${data.links.twitter_screen_name}` : "#"
            }
        };
    } catch (err) {
        console.error("CoinGecko fetch error for", geckoId, err);
        return null;
    }
}

// Dialog Functions
//////////////////////////

function openDialog() { document.getElementById("overlay").style.display = "flex"; }
function closeDialog() { document.getElementById("overlay").style.display = "none"; }
document.getElementById("closeModal").addEventListener("click", closeDialog);

// Set text and color for performance percentages
function setPerformance(elemId, value) {
    const elem = document.getElementById(elemId);
    if (!elem) return;
    elem.innerText = value + "%";
    elem.style.color = (parseFloat(value) < 0) ? "#b00f52ff" : "#078a5cff";
}


// Row Click Event: Show Coin Details
//////////////////////////
marketCapCoinId.forEach(coin => {
    const rowId = coin.id.split("-")[0].toUpperCase() + "-USD";
    const row = document.getElementById(rowId);
    if (!row) return;

    row.addEventListener("click", async () => {
        openDialog();

        // Coinbase Data
        const coinbaseData = await getCoinbaseData(rowId);
        if (coinbaseData) {
            document.getElementById("price").innerText = coinbaseData.lastPrice;
            document.getElementById("volume24h").innerText = formatNumber(coinbaseData.volume);
        }

        // CoinGecko Data
        const geckoData = await getCoinGeckoData(coin.geckoId);
        if (!geckoData) return;

        // Basic Info
        document.getElementById("category").innerText = geckoData.category;
        document.getElementById("rank").innerText = geckoData.rank;

        // Market Data
        document.getElementById("marketCap").innerText = geckoData.marketCap;
        document.getElementById("supply").innerText = formatNumber(geckoData.maxSupply);

        // Performance Percentages with Colors
        setPerformance("change24h", geckoData.change24h);
        setPerformance("change7d", geckoData.change7d);
        setPerformance("change30d", geckoData.change30d);

        // Links
        document.getElementById("OfficialWebsite").href = geckoData.links.homepage;
        document.getElementById("coinBase").href = geckoData.links.blockchain;
        document.getElementById("twitter").href = geckoData.links.twitter;

        // Coin Name
        document.getElementById("dialogTitle").innerText = geckoData.name;

        // coin description
        document.getElementById("dialogDescription").innerText = geckoData.description;

        document.getElementById("coinName").innerHTML = `About ${geckoData.name}`;

        // Icon nex to the coin's name
        updateCoinIcon(geckoData);
    });
});

