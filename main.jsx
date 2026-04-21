import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, Wallet, History, Search, RefreshCw, X,
  ArrowUpRight, Trophy, ExternalLink, Copy, Check, AlertTriangle,
  Activity, Award, BarChart3, Users, Target, Zap
} from 'lucide-react';

const STARTING_BANKROLL = 10000;
const CATEGORIES = ['OVERALL', 'POLITICS', 'SPORTS', 'CRYPTO', 'CULTURE', 'ECONOMICS', 'TECH', 'FINANCE'];
const PERIODS = [
  { id: 'DAY', label: '24h' },
  { id: 'WEEK', label: '7d' },
  { id: 'MONTH', label: '30d' },
  { id: 'ALL', label: 'All' },
];

// localStorage wrapper
const store = {
  get: (key) => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
    catch { return null; }
  },
  set: (key, val) => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  },
};

export default function App() {
  const [tab, setTab] = useState('markets');

  const [bankroll, setBankroll] = useState(STARTING_BANKROLL);
  const [positions, setPositions] = useState([]);
  const [history, setHistory] = useState([]);
  const [watchlist, setWatchlist] = useState([]);

  const [betContext, setBetContext] = useState(null);
  const [marketModal, setMarketModal] = useState(null);
  const [traderModal, setTraderModal] = useState(null);

  useEffect(() => {
    const b = store.get('bankroll'); if (b !== null) setBankroll(b);
    const p = store.get('positions'); if (p) setPositions(p);
    const h = store.get('history'); if (h) setHistory(h);
    const w = store.get('watchlist'); if (w) setWatchlist(w);
  }, []);

  const placeBet = (market, outcomeName, price, usdAmount, sourceTrader = null) => {
    if (usdAmount <= 0 || usdAmount > bankroll || price <= 0) return;
    const shares = usdAmount / price;
    const posId = `${market.marketId}-${outcomeName}`;
    const existing = positions.find(p => p.id === posId);
    let nextPositions;
    if (existing) {
      const newShares = existing.shares + shares;
      const newAvg = (existing.avgPrice * existing.shares + price * shares) / newShares;
      nextPositions = positions.map(p => p.id === posId
        ? { ...p, shares: newShares, avgPrice: newAvg, currentPrice: price }
        : p);
    } else {
      nextPositions = [...positions, {
        id: posId, marketId: market.marketId, question: market.question,
        outcome: outcomeName, shares, avgPrice: price, currentPrice: price,
        copiedFrom: sourceTrader,
      }];
    }
    const nextBankroll = bankroll - usdAmount;
    const nextHistory = [{
      id: `t-${Date.now()}`, ts: Date.now(), type: 'BUY',
      question: market.question, outcome: outcomeName, shares, price, cost: usdAmount,
      copiedFrom: sourceTrader,
    }, ...history];
    setBankroll(nextBankroll); setPositions(nextPositions); setHistory(nextHistory);
    store.set('bankroll', nextBankroll); store.set('positions', nextPositions); store.set('history', nextHistory);
  };

  const closePosition = (pos) => {
    const proceeds = pos.shares * pos.currentPrice;
    const nextPositions = positions.filter(p => p.id !== pos.id);
    const nextBankroll = bankroll + proceeds;
    const nextHistory = [{
      id: `t-${Date.now()}`, ts: Date.now(), type: 'SELL',
      question: pos.question, outcome: pos.outcome, shares: pos.shares,
      price: pos.currentPrice, cost: -proceeds,
    }, ...history];
    setBankroll(nextBankroll); setPositions(nextPositions); setHistory(nextHistory);
    store.set('bankroll', nextBankroll); store.set('positions', nextPositions); store.set('history', nextHistory);
  };

  const toggleWatch = (wallet) => {
    const next = watchlist.includes(wallet) ? watchlist.filter(w => w !== wallet) : [...watchlist, wallet];
    setWatchlist(next); store.set('watchlist', next);
  };

  const resetAccount = () => {
    if (!confirm('Reset paper account? Wipes positions & history.')) return;
    setBankroll(STARTING_BANKROLL); setPositions([]); setHistory([]);
    store.set('bankroll', STARTING_BANKROLL); store.set('positions', []); store.set('history', []);
  };

  const portfolioValue = positions.reduce((s, p) => s + p.shares * p.currentPrice, 0);
  const totalEquity = bankroll + portfolioValue;
  const pnl = totalEquity - STARTING_BANKROLL;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Fraunces:wght@400;600;900&display=swap');
        .font-display { font-family: 'Fraunces', serif; font-feature-settings: 'ss01'; }
        body, input, button, select { font-family: 'JetBrains Mono', monospace; }
      `}</style>

      <header className="border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl leading-none tracking-tight">
                POLY <span className="text-amber-400">//</span> STUDIO
              </h1>
              <p className="text-[9px] text-zinc-500 mt-1 uppercase tracking-[0.2em] hidden sm:block">
                Paper trading · Trader radar · Copy simulation
              </p>
            </div>
            <button onClick={resetAccount} className="text-[9px] uppercase tracking-[0.2em] text-zinc-600 hover:text-red-400 shrink-0">
              Reset
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2 text-xs">
            <Metric label="Cash" value={`$${bankroll.toFixed(0)}`} />
            <Metric label="Pos" value={`$${portfolioValue.toFixed(0)}`} />
            <Metric label="Equity" value={`$${totalEquity.toFixed(0)}`} emphasis />
            <Metric
              label="P&L"
              value={`${pnl >= 0 ? '+' : ''}${pnl.toFixed(0)}`}
              color={pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}
              emphasis
            />
          </div>
        </div>
        <nav className="max-w-7xl mx-auto px-2 sm:px-6 flex gap-0 border-t border-zinc-800/60 overflow-x-auto">
          {[
            { id: 'markets', label: 'Markets', icon: Search },
            { id: 'traders', label: 'Traders', icon: Trophy },
            { id: 'watchlist', label: `Watch (${watchlist.length})`, icon: Target },
            { id: 'portfolio', label: `Port (${positions.length})`, icon: Wallet },
            { id: 'history', label: 'Log', icon: History },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-3 text-[10px] uppercase tracking-[0.15em] flex items-center gap-1.5 border-b-2 transition-colors shrink-0 ${
                tab === t.id ? 'border-amber-400 text-amber-400 font-bold' : 'border-transparent text-zinc-500'
              }`}
            >
              <t.icon size={12} /> {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-20">
        {tab === 'markets' && <MarketsTab onOpenMarket={setMarketModal} />}
        {tab === 'traders' && <TradersTab onInspect={setTraderModal} watchlist={watchlist} onToggleWatch={toggleWatch} />}
        {tab === 'watchlist' && <WatchlistTab watchlist={watchlist} onInspect={setTraderModal} onUnwatch={toggleWatch} />}
        {tab === 'portfolio' && <PortfolioTab positions={positions} bankroll={bankroll} onClose={closePosition} />}
        {tab === 'history' && <HistoryTab history={history} />}
      </main>

      {marketModal && (
        <MarketModal
          event={marketModal}
          onClose={() => setMarketModal(null)}
          onBet={(market, outcomeName, price, amount) => { placeBet(market, outcomeName, price, amount); setMarketModal(null); }}
          bankroll={bankroll}
        />
      )}
      {traderModal && (
        <TraderModal
          trader={traderModal}
          onClose={() => setTraderModal(null)}
          onCopyTrade={(trade) => { setTraderModal(null); setBetContext(trade); }}
          watched={watchlist.includes(traderModal.proxyWallet)}
          onToggleWatch={() => toggleWatch(traderModal.proxyWallet)}
        />
      )}
      {betContext && (
        <CopyBetModal
          context={betContext}
          bankroll={bankroll}
          onClose={() => setBetContext(null)}
          onConfirm={(amount) => {
            placeBet({ marketId: betContext.marketId, question: betContext.question }, betContext.outcomeName, betContext.price, amount, betContext.sourceTrader);
            setBetContext(null);
          }}
        />
      )}
    </div>
  );
}

function Metric({ label, value, color = 'text-zinc-100', emphasis }) {
  return (
    <div>
      <div className="text-[8px] sm:text-[9px] uppercase tracking-[0.2em] text-zinc-500">{label}</div>
      <div className={`font-display ${emphasis ? 'font-bold text-base sm:text-2xl' : 'font-semibold text-sm sm:text-lg'} ${color} truncate`}>
        {value}
      </div>
    </div>
  );
}

function MarketsTab({ onOpenMarket }) {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('volume_24hr');

  const fetchMarkets = async () => {
    setLoading(true); setError(null);
    try {
      const url = `https://gamma-api.polymarket.com/events?active=true&closed=false&limit=50&order=${sortBy}&ascending=false`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setMarkets(Array.isArray(data) ? data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMarkets(); }, [sortBy]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return q ? markets.filter(m => (m.title || '').toLowerCase().includes(q)) : markets;
  }, [markets, search]);

  return (
    <div>
      <div className="flex gap-2 mb-5 flex-wrap">
        <div className="flex-1 min-w-0 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="SEARCH…"
            className="w-full pl-9 pr-3 py-2.5 bg-zinc-900 border border-zinc-800 focus:border-amber-400 focus:outline-none text-xs uppercase tracking-widest"
          />
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="px-2 py-2.5 bg-zinc-900 border border-zinc-800 text-xs uppercase tracking-widest">
          <option value="volume_24hr">24h</option>
          <option value="volume">Total</option>
          <option value="liquidity">Liq</option>
          <option value="end_date">Ending</option>
        </select>
        <button onClick={fetchMarkets} className="px-3 py-2.5 bg-amber-400 text-zinc-950 text-xs uppercase tracking-widest hover:bg-amber-300 flex items-center gap-1 font-bold">
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {error && <ApiError message={error} />}

      {loading && !markets.length ? (
        <Loading text="Loading markets…" />
      ) : (
        <div className="space-y-1.5">
          {filtered.map(event => {
            const sets = getMarketOutcomes(event);
            const topYes = sets[0]?.outcomes?.find(o => /yes/i.test(o.name));
            const vol = event.volume24hr ?? event.volume ?? 0;
            return (
              <div
                key={event.id}
                onClick={() => onOpenMarket(event)}
                className="group border border-zinc-800 bg-zinc-900/40 p-3 sm:p-4 hover:border-amber-400 active:border-amber-400 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-semibold text-sm sm:text-lg leading-snug mb-1 group-hover:text-amber-400">
                      {event.title}
                    </div>
                    <div className="flex gap-3 text-[9px] sm:text-[10px] text-zinc-500 uppercase tracking-widest">
                      <span>Vol · ${Number(vol).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                      <span>{sets.length} mkt</span>
                    </div>
                  </div>
                  {topYes && (
                    <div className="text-right shrink-0">
                      <div className="text-[9px] uppercase tracking-widest text-zinc-500">Yes</div>
                      <div className="font-display font-bold text-xl sm:text-2xl">
                        {(topYes.price * 100).toFixed(0)}<span className="text-zinc-500">¢</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TradersTab({ onInspect, watchlist, onToggleWatch }) {
  const [traders, setTraders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('OVERALL');
  const [period, setPeriod] = useState('MONTH');
  const [orderBy, setOrderBy] = useState('PNL');

  useEffect(() => {
    (async () => {
      setLoading(true); setError(null);
      try {
        const params = new URLSearchParams({ category, timePeriod: period, orderBy, limit: '50' });
        const res = await fetch(`https://data-api.polymarket.com/v1/leaderboard?${params}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setTraders(Array.isArray(data) ? data : []);
      } catch (e) { setError(e.message); }
      finally { setLoading(false); }
    })();
  }, [category, period, orderBy]);

  return (
    <div>
      <div className="p-3 bg-amber-950/20 border border-amber-900/40 mb-4 flex gap-2">
        <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
        <div className="text-[10px] sm:text-[11px] text-amber-200/70 leading-relaxed">
          <span className="font-bold text-amber-300">Screen before you follow.</span> Check across periods, look for 100+ trades & multi-week holds, not one-hit windfalls.
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <FilterRow label="Cat">
          {CATEGORIES.map(c => <Chip key={c} active={category === c} onClick={() => setCategory(c)}>{c}</Chip>)}
        </FilterRow>
        <FilterRow label="Per">
          {PERIODS.map(p => <Chip key={p.id} active={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</Chip>)}
        </FilterRow>
        <FilterRow label="Sort">
          {[{ id: 'PNL', label: 'Profit' }, { id: 'VOL', label: 'Volume' }].map(o =>
            <Chip key={o.id} active={orderBy === o.id} onClick={() => setOrderBy(o.id)}>{o.label}</Chip>
          )}
        </FilterRow>
      </div>

      {error && <ApiError message={error} />}

      {loading ? <Loading text="Scanning wallets…" /> : (
        <div className="space-y-1">
          {traders.map((t, i) => {
            const pnl = t.pnl ?? 0;
            const isPos = pnl >= 0;
            const name = t.userName || `${t.proxyWallet?.slice(0, 8)}…`;
            const watched = watchlist.includes(t.proxyWallet);
            return (
              <div key={t.proxyWallet || i} className="flex items-center gap-3 px-3 py-3 bg-zinc-900/40 border border-zinc-800/60">
                <span className={`font-display font-bold text-lg w-6 text-center shrink-0 ${
                  i === 0 ? 'text-amber-400' : i < 3 ? 'text-amber-200/60' : 'text-zinc-600'
                }`}>{t.rank || (i + 1)}</span>
                <Avatar url={t.profileImage} fallback={name[0]} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-semibold text-xs sm:text-sm truncate">{name}</span>
                    {t.verifiedBadge && <Check size={10} className="text-blue-400 shrink-0" />}
                  </div>
                  <div className={`text-[10px] sm:text-xs font-display font-bold flex items-center gap-0.5 ${
                    orderBy === 'PNL' ? (isPos ? 'text-emerald-400' : 'text-red-400') : 'text-zinc-400'
                  }`}>
                    {orderBy === 'PNL' ? (
                      <>{isPos ? '+' : ''}${Math.abs(pnl).toLocaleString(undefined, { maximumFractionDigits: 0 })}</>
                    ) : (
                      <>${Number(t.vol || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onToggleWatch(t.proxyWallet)}
                    className={`p-2 border ${watched ? 'border-amber-400 bg-amber-400/10 text-amber-400' : 'border-zinc-800 text-zinc-500'}`}
                    title={watched ? 'Unwatch' : 'Watch'}
                  >
                    <Target size={12} />
                  </button>
                  <button
                    onClick={() => onInspect(t)}
                    className="px-3 py-2 text-[10px] uppercase tracking-wider border border-zinc-800 hover:border-amber-400 hover:text-amber-400"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function WatchlistTab({ watchlist, onInspect, onUnwatch }) {
  const [traders, setTraders] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (watchlist.length === 0) return;
    setLoading(true);
    (async () => {
      const updates = {};
      await Promise.all(watchlist.map(async (wallet) => {
        try {
          const res = await fetch(`https://data-api.polymarket.com/v1/leaderboard?user=${wallet}&timePeriod=ALL`);
          if (res.ok) {
            const data = await res.json();
            updates[wallet] = (Array.isArray(data) && data[0]) ? data[0] : { proxyWallet: wallet };
          }
        } catch { updates[wallet] = { proxyWallet: wallet }; }
      }));
      setTraders(updates); setLoading(false);
    })();
  }, [watchlist]);

  if (watchlist.length === 0) {
    return (
      <div className="text-center py-20">
        <Target size={32} className="mx-auto text-zinc-700 mb-3" />
        <div className="font-display text-xl mb-2">No watched traders</div>
        <div className="text-zinc-500 text-xs px-6">Browse Traders tab, tap the target icon to watch wallets.</div>
      </div>
    );
  }

  return (
    <div>
      {loading && <div className="text-zinc-600 text-xs mb-3">Refreshing…</div>}
      <div className="space-y-2">
        {watchlist.map(wallet => {
          const t = traders[wallet] || { proxyWallet: wallet };
          const name = t.userName || `${wallet.slice(0, 10)}…`;
          const pnl = t.pnl ?? 0;
          return (
            <div key={wallet} className="p-3 bg-zinc-900/40 border border-zinc-800">
              <div className="flex items-start gap-3 mb-3">
                <Avatar url={t.profileImage} fallback={name[0]} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="font-semibold text-sm truncate">{name}</div>
                    {t.verifiedBadge && <Check size={11} className="text-blue-400 shrink-0" />}
                  </div>
                  <div className="text-[9px] text-zinc-600 truncate">{wallet}</div>
                  {t.pnl !== undefined && (
                    <div className={`text-xs font-display font-bold mt-1 ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {pnl >= 0 ? '+' : ''}${pnl.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      <span className="text-[9px] text-zinc-500 ml-1 uppercase tracking-widest font-normal">all-time</span>
                    </div>
                  )}
                </div>
                <button onClick={() => onUnwatch(wallet)} className="text-zinc-600 p-1"><X size={14} /></button>
              </div>
              <button
                onClick={() => onInspect(t)}
                className="w-full py-2 border border-zinc-700 hover:border-amber-400 hover:text-amber-400 text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <Zap size={11} /> View & Copy Trades
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PortfolioTab({ positions, bankroll, onClose }) {
  if (positions.length === 0) {
    return (
      <div className="text-center py-20">
        <Wallet size={32} className="mx-auto text-zinc-700 mb-3" />
        <div className="font-display text-xl mb-2">No positions yet</div>
        <div className="text-zinc-500 text-xs">${bankroll.toFixed(2)} available</div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {positions.map(p => {
        const value = p.shares * p.currentPrice;
        const cost = p.shares * p.avgPrice;
        const pnl = value - cost;
        const pct = cost > 0 ? (pnl / cost) * 100 : 0;
        return (
          <div key={p.id} className="border border-zinc-800 bg-zinc-900/40 p-3">
            <div className="flex items-start gap-2 mb-2">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-xs sm:text-sm">{p.question}</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  {p.shares.toFixed(1)} × {p.outcome} · avg {(p.avgPrice * 100).toFixed(1)}¢
                </div>
                {p.copiedFrom && (
                  <div className="text-[9px] text-amber-400/80 mt-0.5 flex items-center gap-1">
                    <Users size={9} /> copied from {p.copiedFrom.slice(0, 8)}…
                  </div>
                )}
              </div>
              <div className="text-right shrink-0">
                <div className="font-display font-bold text-sm">${value.toFixed(2)}</div>
                <div className={`text-[10px] ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)} ({pct.toFixed(1)}%)
                </div>
              </div>
            </div>
            <button
              onClick={() => onClose(p)}
              className="w-full py-2 border border-zinc-800 hover:border-zinc-600 text-[10px] uppercase tracking-widest"
            >
              Close Position
            </button>
          </div>
        );
      })}
    </div>
  );
}

function HistoryTab({ history }) {
  if (history.length === 0) return <div className="text-center py-20 text-zinc-600 text-xs uppercase tracking-widest">No trades yet</div>;
  return (
    <div className="space-y-1">
      {history.map(t => (
        <div key={t.id} className="p-3 bg-zinc-900/40 border border-zinc-800/60 text-xs">
          <div className="flex items-center gap-2 mb-1">
            <span className={`font-bold text-[10px] ${t.type === 'BUY' ? 'text-emerald-400' : 'text-red-400'}`}>{t.type}</span>
            <span className="flex-1 font-semibold truncate">{t.question}</span>
            <span className="font-bold">${Math.abs(t.cost).toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-zinc-500">
            <span>{t.outcome}</span>
            <span>·</span>
            <span>{t.shares.toFixed(1)} @ {(t.price * 100).toFixed(1)}¢</span>
            <span className="ml-auto">{new Date(t.ts).toLocaleDateString()}</span>
          </div>
          {t.copiedFrom && (
            <div className="text-[9px] text-amber-400/70 mt-1 flex items-center gap-1">
              <Users size={9} /> {t.copiedFrom.slice(0, 10)}…
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function MarketModal({ event, onClose, onBet, bankroll }) {
  const [amount, setAmount] = useState(100);
  const [picked, setPicked] = useState(null);
  const sets = getMarketOutcomes(event);
  return (
    <ModalShell onClose={onClose}>
      <div className="flex items-start justify-between p-4 sm:p-6 border-b border-zinc-800">
        <h2 className="font-display font-bold text-lg sm:text-2xl leading-tight pr-4">{event.title}</h2>
        <button onClick={onClose} className="text-zinc-500 p-1 shrink-0"><X size={20} /></button>
      </div>
      <div className="p-4 sm:p-6 space-y-3 max-h-[50vh] overflow-y-auto">
        {sets.map(m => (
          <div key={m.marketId} className="border border-zinc-800 p-3">
            <div className="text-xs sm:text-sm font-semibold mb-3">{m.question}</div>
            <div className="grid grid-cols-2 gap-2">
              {m.outcomes.map(o => (
                <button
                  key={o.name}
                  onClick={() => setPicked({ marketId: m.marketId, question: m.question, outcomeName: o.name, price: o.price })}
                  className={`p-3 border text-left transition-colors ${
                    picked?.marketId === m.marketId && picked?.outcomeName === o.name
                      ? 'border-amber-400 bg-amber-400/10 text-amber-400' : 'border-zinc-800'
                  }`}
                >
                  <div className="text-[9px] uppercase tracking-widest text-zinc-500">{o.name}</div>
                  <div className="font-display font-bold text-lg">{(o.price * 100).toFixed(0)}¢</div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {picked && (
        <BetFooter
          label={`Buy ${picked.outcomeName} @ ${(picked.price * 100).toFixed(1)}¢`}
          amount={amount} setAmount={setAmount} bankroll={bankroll} price={picked.price}
          onConfirm={() => onBet({ marketId: picked.marketId, question: picked.question }, picked.outcomeName, picked.price, amount)}
        />
      )}
    </ModalShell>
  );
}

function TraderModal({ trader, onClose, onCopyTrade, watched, onToggleWatch }) {
  const [activity, setActivity] = useState(null);
  const [positions, setPositions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      setLoading(true); setError(null);
      try {
        const [actRes, posRes] = await Promise.all([
          fetch(`https://data-api.polymarket.com/activity?user=${trader.proxyWallet}&limit=50&type=TRADE`),
          fetch(`https://data-api.polymarket.com/positions?user=${trader.proxyWallet}&limit=20&sortBy=CURRENT&sortDirection=DESC`),
        ]);
        if (actRes.ok) setActivity(await actRes.json());
        if (posRes.ok) setPositions(await posRes.json());
      } catch (e) { setError(e.message); }
      finally { setLoading(false); }
    })();
  }, [trader.proxyWallet]);

  return (
    <ModalShell onClose={onClose} wide>
      <div className="flex items-start justify-between p-4 sm:p-6 border-b border-zinc-800">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar url={trader.profileImage} fallback={(trader.userName || 'A')[0]} />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg sm:text-2xl truncate">{trader.userName || 'Anonymous'}</h2>
            <div className="text-[9px] text-zinc-600 truncate">{trader.proxyWallet}</div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onToggleWatch}
            className={`px-2 py-1.5 text-[10px] uppercase tracking-widest border ${
              watched ? 'border-amber-400 text-amber-400 bg-amber-400/10' : 'border-zinc-700'
            }`}
          >
            {watched ? '★' : 'Watch'}
          </button>
          <button onClick={onClose} className="text-zinc-500 p-1"><X size={20} /></button>
        </div>
      </div>
      {loading ? <Loading text="Loading…" /> : error ? <div className="p-6 text-red-400 text-sm">Error: {error}</div> : (
        <div className="p-4 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {positions && positions.length > 0 && (
            <div>
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2 flex items-center gap-2">
                <Award size={11} /> Open Positions · tap to copy
              </h3>
              <div className="space-y-1">
                {positions.slice(0, 10).map((p, i) => {
                  const pnl = p.cashPnl || 0;
                  return (
                    <button
                      key={i}
                      onClick={() => onCopyTrade({
                        marketId: p.conditionId, question: p.title, outcomeName: p.outcome,
                        price: p.curPrice, sourceTrader: trader.proxyWallet,
                      })}
                      className="w-full text-left flex items-center gap-2 p-2 bg-zinc-900/40 border border-zinc-800 hover:border-amber-400"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-semibold text-xs">{p.title}</div>
                        <div className="text-[10px] text-zinc-500">
                          {p.outcome} · {p.size?.toFixed(0)}sh · {(p.curPrice * 100).toFixed(1)}¢
                        </div>
                      </div>
                      <div className={`text-right shrink-0 ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        <div className="font-bold text-xs">{pnl >= 0 ? '+' : ''}${pnl.toFixed(0)}</div>
                      </div>
                      <div className="px-2 py-1 bg-amber-400/10 text-amber-400 text-[9px] uppercase tracking-widest border border-amber-400/30 shrink-0">
                        Copy
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {activity && activity.length > 0 && (
            <div>
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2 flex items-center gap-2">
                <BarChart3 size={11} /> Recent Trades
              </h3>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {activity.slice(0, 20).map((a, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 bg-zinc-900/40 border border-zinc-800/60 text-[11px]">
                    <span className={`font-bold w-8 shrink-0 ${a.side === 'BUY' ? 'text-emerald-400' : 'text-red-400'}`}>{a.side || '—'}</span>
                    <span className="flex-1 truncate">{a.title}</span>
                    <span className="text-zinc-500 shrink-0">{(a.price * 100).toFixed(1)}¢</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}

function CopyBetModal({ context, bankroll, onClose, onConfirm }) {
  const [amount, setAmount] = useState(100);
  return (
    <ModalShell onClose={onClose}>
      <div className="flex items-start justify-between p-4 sm:p-6 border-b border-zinc-800">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-amber-400 flex items-center gap-1.5 mb-2">
            <Users size={11} /> Copy · {context.sourceTrader?.slice(0, 10)}…
          </div>
          <h2 className="font-display font-bold text-base sm:text-xl leading-tight">{context.question}</h2>
        </div>
        <button onClick={onClose} className="text-zinc-500 p-1 shrink-0"><X size={20} /></button>
      </div>
      <BetFooter
        label={`Buy ${context.outcomeName} @ ${(context.price * 100).toFixed(1)}¢`}
        amount={amount} setAmount={setAmount} bankroll={bankroll} price={context.price}
        onConfirm={() => onConfirm(amount)}
      />
    </ModalShell>
  );
}

function BetFooter({ label, amount, setAmount, bankroll, price, onConfirm }) {
  const shares = price > 0 ? amount / price : 0;
  const insufficient = amount > bankroll;
  return (
    <div className="p-4 sm:p-6 border-t border-zinc-800 bg-zinc-900/60">
      <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2">{label}</div>
      <div className="flex gap-2 mb-3">
        <input
          type="number" inputMode="decimal" value={amount}
          onChange={e => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
          className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 focus:border-amber-400 focus:outline-none"
          placeholder="USD"
        />
        {[25, 100, 500].map(v => (
          <button key={v} onClick={() => setAmount(v)} className="px-2 py-2 border border-zinc-800 text-xs">${v}</button>
        ))}
      </div>
      <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-3 uppercase tracking-widest">
        <span>≈ {shares.toFixed(2)} shares</span>
        <span>Max ${shares.toFixed(2)}</span>
      </div>
      <button
        disabled={amount <= 0 || insufficient || price <= 0}
        onClick={onConfirm}
        className="w-full py-3 bg-amber-400 text-zinc-950 uppercase tracking-[0.2em] text-xs font-bold hover:bg-amber-300 disabled:bg-zinc-800 disabled:text-zinc-600"
      >
        {insufficient ? 'Insufficient funds' : price <= 0 ? 'Unavailable' : `Place bet · $${amount}`}
      </button>
    </div>
  );
}

function ModalShell({ children, onClose, wide }) {
  return (
    <div className="fixed inset-0 bg-black/80 z-30 flex items-end sm:items-start justify-center sm:p-4 overflow-y-auto" onClick={onClose}>
      <div
        className={`bg-zinc-950 border border-zinc-800 ${wide ? 'sm:max-w-3xl' : 'sm:max-w-2xl'} w-full sm:my-8`}
        onClick={e => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function Avatar({ url, fallback }) {
  const [broken, setBroken] = useState(false);
  if (url && !broken) {
    return <img src={url} alt="" className="w-8 h-8 rounded-full bg-zinc-800 shrink-0 object-cover" onError={() => setBroken(true)} />;
  }
  return <div className="w-8 h-8 rounded-full bg-zinc-800 shrink-0 flex items-center justify-center text-xs text-zinc-500">{fallback}</div>;
}

function FilterRow({ label, children }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-[9px] uppercase tracking-[0.2em] text-zinc-600 w-8 shrink-0">{label}</span>
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 text-[10px] uppercase tracking-widest border ${
        active ? 'border-amber-400 bg-amber-400 text-zinc-950 font-bold' : 'border-zinc-800 text-zinc-500'
      }`}
    >
      {children}
    </button>
  );
}

function ApiError({ message }) {
  return <div className="p-3 border border-red-900/60 bg-red-950/20 text-red-300 text-xs mb-4">Error: {message}</div>;
}

function Loading({ text }) {
  return <div className="text-center py-12 text-zinc-600 text-xs uppercase tracking-widest">{text}</div>;
}

function getMarketOutcomes(event) {
  if (!event?.markets || event.markets.length === 0) return [];
  return event.markets.map(m => {
    let prices = [], outcomes = [];
    try {
      prices = typeof m.outcomePrices === 'string' ? JSON.parse(m.outcomePrices) : (m.outcomePrices || []);
      outcomes = typeof m.outcomes === 'string' ? JSON.parse(m.outcomes) : (m.outcomes || []);
    } catch {}
    return {
      marketId: m.id, conditionId: m.conditionId, question: m.question || event.title,
      outcomes: outcomes.map((name, i) => ({ name, price: parseFloat(prices[i] || 0) })),
    };
  });
}
