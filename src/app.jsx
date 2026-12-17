import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  House,
  ShoppingCart,
  Coffee,
  Car,
  HeartPulse,
  Music,
  ShoppingBag,
  Tags,
  Plane,
  BriefcaseBusiness,
  MonitorPlay,
  Zap,
  Landmark,
  Wallet,
  CreditCard,
  Banknote,
  CalendarDays,
  LayoutGrid,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Settings2,
  Users,
  UserRound,
  X,
  Check,
  Repeat2,
  ChartPie,
  ReceiptText,
  Search,
  Pencil,
  Trash2,
  Cloud,
  Download,
  Upload,
  Sun,
  Eye,
  EyeOff,
  CalendarCheck2,
  Calculator,
  Layers,
  Smartphone,
  FileSpreadsheet,
} from 'lucide-react';
import {
  pad,
  month,
  date,
  today,
  shift,
  days,
  money,
  cents,
  decimal,
  sum,
  initial,
  rows,
  monthly,
  statusKey,
  settled,
  normalized,
  amountFor,
  amortized,
  coefficient,
  estimate,
  merge,
  example,
} from './model.js';
import { CloudPanel, exchange, backup, restore, Bank, readCache, writeCache } from './storage.jsx';
import './app.css';
const icons = {
  home: House,
  cart: ShoppingCart,
  cup: Coffee,
  car: Car,
  heart: HeartPulse,
  music: Music,
  bag: ShoppingBag,
  plane: Plane,
  case: BriefcaseBusiness,
  tv: MonitorPlay,
  zap: Zap,
  tag: Tags,
  card: CreditCard,
  cash: Banknote,
  bank: Landmark,
  wallet: Wallet,
  move: ArrowLeftRight,
};
const colors = ['#dce4ff', '#dcf4dc', '#ffdfca', '#d4f1f7', '#fff0ad', '#ece0ff', '#ffdae3', '#e4e9ef'];
const dark = ['#304cce', '#177456', '#a64520', '#007583', '#8e5a02', '#7145b4', '#b53763', '#526176'];
const uid = () => crypto.randomUUID();
const labelMonth = (m) =>
  date(m + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
const short = (d) => date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
const times = (r) =>
  !r.every
    ? 'Una volta'
    : r.unit === 'month' && r.every === 12
      ? 'Ogni anno'
      : 'Ogni ' +
        (r.every > 1 ? r.every + ' ' : '') +
        { day: ['giorno', 'giorni'], week: ['settimana', 'settimane'], month: ['mese', 'mesi'] }[
          r.unit
        ][+(r.every > 1)];
const blankTax = (y) => ({
  id: 'tax' + y,
  group: 'tax',
  jobs: [{ code: '', coef: '', last: '', income: '' }],
  open: '',
  reduced: false,
  rate: '',
  deduct: '',
  manual: '',
  adv: '',
  saved: '',
  target: '',
});
function Badge({ item = {}, size = 21 }) {
  const Icon = icons[item.icon] || Tags;
  let i = item.color || 0;
  return (
    <span className="badge" style={{ background: colors[i], color: dark[i] }}>
      <Icon size={size} />
    </span>
  );
}
function Empty({ icon: Icon = ReceiptText, title, children, action, click }) {
  return (
    <div className="empty">
      <Icon size={30} />
      <b>{title}</b>
      {children && <small>{children}</small>}
      {action && (
        <button className="link" onClick={click}>
          {action}
        </button>
      )}
    </div>
  );
}
function Sheet({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.querySelector('.amount input')?.focus();
    document.body.classList.add('lock');
    return () => {
      el.close();
      document.body.classList.remove('lock');
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <header>
          <h2>{title}</h2>
          <button className="circle" aria-label="Chiudi" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
function Seg({ value, set, items }) {
  return (
    <div className="seg">
      {items.map(([id, n]) => (
        <button
          type="button"
          className={id === value ? 'selected' : ''}
          key={id}
          onClick={() => set(id)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
function Line({ name, amount, children }) {
  return (
    <div className="line">
      <span>{name}</span>
      <b>{children ?? money(amount)}</b>
    </div>
  );
}
function Field({ label, value, set, ...props }) {
  return (
    <label>
      {label}
      <input
        inputMode="decimal"
        value={value ?? ''}
        placeholder="0,00"
        onChange={(e) => set(e.target.value)}
        {...props}
      />
    </label>
  );
}
function Option({ label, value, set, items }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {items.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
function Toggle({ value, set, children }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} />
      {children}
    </label>
  );
}
function App() {
  const [scope, setScope] = useState(localStorage.getItem('moka-space') || 'me');
  const [db, setDB] = useState(() => readCache(scope));
  const [page, setPage] = useState('home'),
    [modal, show] = useState(null),
    [notice, say] = useState(''),
    [hidden, hide] = useState(false);
  const [m, setM] = useState(month(today())),
    [day, setDay] = useState(''),
    [filter, setFilter] = useState('all'),
    [query, search] = useState(''),
    [category, setCat] = useState('');
  const [prefs, configure] = useState(() =>
    JSON.parse(localStorage.getItem('moka-sync-' + scope) || 'null'),
  );
  const [syncState, status] = useState(''),
    [tick, refresh] = useState(0);
  const gesture = useRef(),
    dbRef = useRef(db),
    timer = useRef();
  const demo = scope === 'demo',
    family = scope === 'family',
    scopeName = family ? 'Famiglia' : demo ? 'Esempio' : 'Personale';
  const accounts = rows(db, 'account'),
    cats = rows(db, 'category'),
    paid = settled(db),
    list = monthly(db, m),
    out = list.filter((r) => r.kind === 'out'),
    expenses = sum(out),
    spent = sum(out.filter((r) => r.done)),
    earned = sum(list.filter((r) => r.kind === 'in' && r.done)),
    pending = list.filter((r) => !r.done),
    due = expenses - spent;
  const year = m.slice(0, 4),
    tax = db['tax' + year],
    result = tax && estimate(tax, year),
    shares = amortized(paid, m);
  const next = (n) => {
    const a = shift(m, n);
    if (+a.slice(0, 4) >= 1900 && +a.slice(0, 4) <= 2199) {
      setM(a);
      setDay('');
    }
  };
  const close = () => show(null);
  function toast(s) {
    say(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(''), 2900);
  }
  function replace(newDB) {
    if (!demo && !writeCache(scope, newDB)) {
      alert('Spazio insufficiente. Esporta una copia prima di continuare.');
      return false;
    }
    dbRef.current = newDB;
    setDB(newDB);
    return true;
  }
  function save(items, msg = 'Salvato') {
    let data = demo ? { ...dbRef.current } : merge(dbRef.current, readCache(scope));
    for (let r of items) data[r.id] = { ...r, t: Math.max(Date.now(), (data[r.id]?.t || 0) + 1) };
    if (replace(data)) {
      close();
      toast(msg);
    }
  }
  function change(s) {
    if (s === 'demo') {
      setM(month(today()));
    } else localStorage.setItem('moka-space', s);
    const data = s === 'demo' ? example(month(today())) : readCache(s);
    dbRef.current = data;
    setDB(data);
    setScope(s);
    status('');
    configure(JSON.parse(localStorage.getItem('moka-sync-' + s) || 'null'));
    go('home');
  }
  useEffect(() => {
    if (demo) return;
    function update(e) {
      if (e.key === 'moka-v1-' + scope && e.newValue) {
        const data = merge(dbRef.current, JSON.parse(e.newValue));
        dbRef.current = data;
        setDB(data);
      }
    }
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, [scope]);
  useEffect(() => {
    if (!prefs || demo) return;
    let stop = false,
      running = false;
    async function sync() {
      if (stop || running || document.hidden) return;
      running = true;
      status('Sincronizzo…');
      try {
        const newer = await exchange(prefs, db);
        if (!stop) {
          const latest = merge(dbRef.current, newer);
          if (JSON.stringify(latest) !== JSON.stringify(dbRef.current) && !replace(latest)) {
            status('Memoria locale piena');
            return;
          }
          status('Sincronizzato');
        }
      } catch (e) {
        if (!stop) {
          if (e.message === 'retry') refresh(n => n + 1);
          else status(e.message === 'size' ? 'Cloud pieno · copia locale' : 'Solo locale · riprova');
        }
      } finally {
        running = false;
      }
    }
    const start = setTimeout(sync, 550),
      id = setInterval(sync, 60000);
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      stop = true;
      clearTimeout(start);
      clearInterval(id);
      window.removeEventListener('online', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [db, prefs, tick, scope]);
  function go(p, f = 'all') {
    setPage(p);
    setDay('');
    setFilter(f);
    setCat('');
    search('');
    close();
    window.scrollTo(0, 0);
  }
  function add(p = {}) {
    show({ name: 'entry', start: day || (month(today()) === m ? today() : m + '-01'), ...p });
  }
  function toggle(r) {
    save(
      [{ id: statusKey(r.id, r.d), parent: r.id, group: 'status', d: r.d, done: !r.done }],
      r.done ? 'Riaperto' : r.kind === 'in' ? 'Incasso registrato' : 'Pagamento registrato',
    );
  }
  function gestures(e) {
    const g = gesture.current;
    if (!g || modal || e.target.closest('dialog')) return;
    const dx = e.changedTouches[0].clientX - g.x,
      dy = e.changedTouches[0].clientY - g.y;
    gesture.current = null;
    if (g.plus && dy < -35) {
      add();
    } else if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.8 && page !== 'accounts')
      next((dx < 0 ? 1 : -1) * (page === 'tax' ? 12 : 1));
  }
  const nav = [
    ['home', LayoutGrid, 'Home'],
    ['calendar', CalendarDays, 'Calendario'],
    ['accounts', Wallet, 'Conti'],
    ['tax', Calculator, 'Tasse'],
  ];
  const sections = [
    ...nav,
    ['list', ReceiptText, 'Movimenti'],
    ['analysis', ChartPie, 'Analisi'],
    ['plans', Repeat2, 'Ricorrenti'],
    ['amort', Layers, 'Ammortamenti'],
  ];
  const open = (n) => show({ name: n });
  const euro = (x) => (hidden ? '••••' : money(x));
  const logo = (
    <button className="logo" onClick={() => go('home')}>
      <img src="./logo.svg" alt="" />
      moka
    </button>
  );
  const space = (
    <button className="space" onClick={() => open('spaces')}>
      {family ? <Users /> : <UserRound />}
      {scopeName}
      <ChevronDown size={16} />
    </button>
  );
  const settings = (
    <button className="circle" aria-label="Impostazioni" onClick={() => open('settings')}>
      <Settings2 />
    </button>
  );
  const dateBar = page !== 'accounts' && (
    <div className="datebar">
      <button aria-label="Indietro" onClick={() => next(page === 'tax' ? -12 : -1)}>
        <ChevronLeft />
      </button>
      <button onClick={() => open('date')}>
        {page === 'tax' ? year : labelMonth(m)} <ChevronDown size={16} />
      </button>
      <button aria-label="Avanti" onClick={() => next(page === 'tax' ? 12 : 1)}>
        <ChevronRight />
      </button>
    </div>
  );
  function Row({ r }) {
    let transfer = r.kind === 'move',
      cat = transfer ? { icon: 'move', color: 5 } : db[r.cat];
    return (
      <div className="record">
        <button className="item" onClick={() => add({ r })}>
          <Badge item={cat} />
          <span className="grow">
            <b>
              {r.name || cat?.name || 'Giroconto'} {!!r.every && <Repeat2 size={14} />}
            </b>
            <small>
              {short(r.d)} · {db[r.acc]?.name}
              {transfer ? ' → ' + db[r.to]?.name : ''}
            </small>
          </span>
          <span className={'value ' + r.kind}>
            <b>
              {!hidden && (r.kind === 'out' ? '−' : r.kind === 'in' ? '+' : '')}
              {euro(r.amount)}
            </b>
            {!r.done && (
              <small className={r.d < today() ? 'late' : 'wait'}>
                {r.d < today() ? 'Scaduto' : r.kind === 'in' ? 'Da incassare' : 'In attesa'}
              </small>
            )}
          </span>
        </button>
        <button
          aria-label={r.done ? 'Riapri ' + r.name : 'Conferma ' + r.name}
          className={'check ' + (r.done ? 'done' : '')}
          onClick={() => toggle(r)}
        >
          <Check size={16} />
        </button>
      </div>
    );
  }
  function Records({ data, empty }) {
    return data.length
      ? data.map((r) => <Row key={r.id + r.d} r={r} />)
      : empty || <Empty title="Nessun movimento" action="Aggiungi movimento" click={() => add()} />;
  }
  function Account({ a }) {
    return (
      <button className="item account" onClick={() => show({ name: 'account', r: a })}>
        <Badge item={a} />
        <span className="grow">
          <b>{a.name}</b>
        </span>
        <b>{euro(a.balance + sum(paid, (r) => amountFor(r, a.id)))}</b>
        <ChevronRight size={17} />
      </button>
    );
  }
  const links = [
    ['plans', Repeat2, 'Ricorrenti'],
    ['analysis', ChartPie, 'Analisi'],
    ['amort', Layers, 'Ammortamenti'],
  ];
  const home = (
    <div className="grid">
      <article className="hero">
        <div className="label">
          Saldo del mese{' '}
          <button aria-label="Mostra o nascondi importi" onClick={() => hide(!hidden)}>
            {hidden ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        <strong className={earned - spent > 99999999 || spent - earned > 99999999 ? 'smaller' : ''}>
          {euro(earned - spent)}
        </strong>
        <div className="totals">
          {[
            ['in', ArrowDownLeft, 'Entrate', earned],
            ['out', ArrowUpRight, 'Uscite', spent],
          ].map(([k, I, n, v]) => (
            <button key={k} onClick={() => go('list', k)}>
              <span>
                <I />
                {n}
              </span>
              <b>{euro(v)}</b>
            </button>
          ))}
        </div>
      </article>
      <article className="bill">
        <header>
          <h2>Spese del mese</h2>
          <button className="link" onClick={() => go('analysis')}>
            Dettagli
          </button>
        </header>
        <div className="billbody">
          <div
            className="ring"
            style={{ '--degree': expenses ? (spent / expenses) * 360 + 'deg' : '0deg' }}
          >
            <div>
              <b>{expenses ? Math.round((spent / expenses) * 100) : 0}%</b>
              <small>pagato</small>
            </div>
          </div>
          <div className="numbers">
            <button onClick={() => go('list', 'paid')}>
              <small>
                <i />
                Già pagato
              </small>
              <b>{euro(spent)}</b>
            </button>
            <button onClick={() => go('list', 'due')}>
              <small>
                <i />
                Da pagare
              </small>
              <b>{euro(due)}</b>
            </button>
          </div>
        </div>
        <Line name="Totale previsto">{euro(expenses)}</Line>
      </article>
      <div className="quick">
        {links.map(([k, I, t]) => (
          <button key={k} onClick={() => go(k)}>
            <I />
            {t}
          </button>
        ))}
      </div>
      <article className="activity">
        <header>
          <h2>Ultimi movimenti</h2>
          <button className="link" onClick={() => go('list')}>
            Tutti
          </button>
        </header>
        <Records
          data={list
            .filter((r) => r.done)
            .reverse()
            .slice(0, 5)}
          empty={
            <div className="start">
              <div className="stamp">
                <ReceiptText />
                <span>+</span>
              </div>
              <b>Il primo movimento</b>
              <small>Tocca il + o trascinalo verso l’alto per iniziare.</small>
              <button className="soft" onClick={() => add()}>
                <Plus size={19} /> Nuova spesa
              </button>
            </div>
          }
        />
      </article>
      <article>
        <header>
          <h2>Scadenze</h2>
          <button className="link" onClick={() => go('calendar')}>
            Calendario
          </button>
        </header>
        <Records
          data={pending.slice(0, 4)}
          empty={
            <Empty
              title="Niente in sospeso"
              icon={CalendarCheck2}
              action="Aggiungi ricorrente"
              click={() => add({ repeat: true })}
            />
          }
        />
      </article>
      {!demo && !rows(db, 'entry').length && (
        <button className="try" onClick={() => change('demo')}>
          <Sun />
          Esplora Moka con dati di esempio
          <ChevronRight />
        </button>
      )}
    </div>
  );
  const last = [...list]
    .reverse()
    .filter(
      (r) =>
        (!category || r.cat === category) &&
        {
          all: true,
          due: !r.done && r.kind === 'out',
          paid: r.done && r.kind === 'out',
          in: r.kind === 'in' && r.done,
          out: r.kind === 'out' && r.done,
          pending: !r.done,
          repeat: !!r.every,
        }[filter] &&
        [r.name, db[r.cat]?.name, db[r.acc]?.name, r.note]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const history = (
    <article>
      <div className="search">
        <Search />
        <input placeholder="Cerca movimenti" value={query} onChange={(e) => search(e.target.value)} />
      </div>
      <div className="pair">
        <Option
          label="Mostra"
          value={filter}
          set={setFilter}
          items={[
            ['all', 'Tutto'],
            ['out', 'Uscite'],
            ['in', 'Entrate'],
            ['paid', 'Già pagato'],
            ['due', 'Da pagare'],
            ['pending', 'In attesa'],
            ['repeat', 'Ricorrenti'],
          ]}
        />
        <Option
          label="Categoria"
          value={category}
          set={setCat}
          items={[['', 'Tutte'], ...cats.map((c) => [c.id, c.name])]}
        />
      </div>
      <Records data={last} />
    </article>
  );
  const offset = (date(m + '-01').getDay() + 6) % 7;
  const calendar = (
    <div className="grid">
      <article>
        <div className="calendar">
          {'LMMGVSD'.split('').map((d, i) => (
            <small key={i}>{d}</small>
          ))}
          {Array(offset)
            .fill(0)
            .map((_, i) => (
              <span key={i} />
            ))}
          {Array.from({ length: days(m) }, (_, i) => {
            const d = m + '-' + pad(i + 1),
              items = list.filter((r) => r.d === d && (filter !== 'repeat' || r.every));
            return (
              <button
                key={d}
                className={day === d ? 'chosen' : today() === d ? 'today' : ''}
                onClick={() => setDay(day === d ? '' : d)}
              >
                {i + 1}
                <span>
                  {items.slice(0, 3).map((r, j) => (
                    <i key={j} className={r.done ? 'settled' : 'open'} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="legend">
          <span>
            <i className="settled" />
            Registrato
          </span>
          <span>
            <i className="open" />
            In attesa
          </span>
        </div>
        <Seg
          value={filter}
          set={setFilter}
          items={[
            ['all', 'Tutti'],
            ['repeat', 'Ricorrenti'],
          ]}
        />
      </article>
      <article>
        <header>
          <h2>{day ? short(day) : 'Agenda del mese'}</h2>
          <button className="link" onClick={() => add()}>
            Aggiungi
          </button>
        </header>
        <Records data={list.filter((r) => (!day || r.d === day) && (filter !== 'repeat' || r.every))} />
      </article>
    </div>
  );
  const balances = (
    <div className="grid">
      <article>
        <small>Disponibilità su tutti i conti</small>
        <h1>
          {euro(
            sum(accounts, (r) => r.balance) +
              sum(paid, (r) => (r.kind === 'move' ? 0 : r.kind === 'in' ? r.amount : -r.amount)),
          )}
        </h1>
        {accounts.map((a) => (
          <Account key={a.id} a={a} />
        ))}
        <div className="actions">
          <button className="soft" onClick={() => open('account')}>
            <Plus />
            Conto
          </button>
          <button className="soft" onClick={() => add({ kind: 'move' })}>
            <ArrowLeftRight />
            Giroconto
          </button>
        </div>
        <p>I saldi includono tutti i movimenti confermati, anche fuori dal mese selezionato.</p>
      </article>
      <article>
        <header>
          <h2>Categorie</h2>
          <button className="link" onClick={() => open('category')}>
            Aggiungi
          </button>
        </header>
        <div className="cats">
          {cats.map((a) => (
            <button key={a.id} onClick={() => show({ name: 'category', r: a })}>
              <Badge item={a} />
              {a.name}
            </button>
          ))}
        </div>
      </article>
    </div>
  );
  const recurring = rows(db, 'entry').filter(
    (r) => !!r.every && (!r.end || month(r.end) >= m) && month(r.start) <= m,
  );
  const plans = (
    <article>
      <header>
        <h2>Ricorrenze attive</h2>
        <button className="link" onClick={() => add({ repeat: true })}>
          Aggiungi
        </button>
      </header>
      <Line name="Uscite medie mensili">
        {euro(
          sum(
            recurring.filter((r) => r.kind === 'out'),
            normalized,
          ),
        )}
      </Line>
      <p>Le spese annuali sono divise per 12. Per le settimanali si considerano 52 settimane.</p>
      {recurring.map((r) => (
        <button key={r.id} className="item" onClick={() => add({ r, series: true })}>
          <Badge item={db[r.cat]} />
          <span className="grow">
            <b>{r.name}</b>
            <small>
              {times(r)} · {short(r.start)} {r.start.slice(0, 4)}
            </small>
          </span>
          <span className="value">
            <b>
              {r.kind === 'in' ? '+' : ''}
              {euro(r.amount)}
            </b>
            <small>{euro(normalized(r))}/mese</small>
          </span>
          <Pencil size={17} />
        </button>
      ))}
      {!recurring.length && (
        <Empty
          icon={Repeat2}
          title="Ancora nessuna ricorrenza"
          action="Crea una ricorrenza"
          click={() => add({ repeat: true })}
        />
      )}
      <h3>Nel calendario</h3>
      <Records
        data={list.filter((r) => r.every)}
        empty={<p>Nessun addebito o incasso ricorrente nel mese.</p>}
      />
    </article>
  );
  const analysis = (
    <div className="grid">
      <article>
        <h2>Spese per categoria</h2>
        {cats
          .map((c) => ({ ...c, amount: sum(out.filter((r) => r.cat === c.id)) }))
          .filter((c) => c.amount)
          .sort((a, b) => b.amount - a.amount)
          .map((c) => (
            <button
              key={c.id}
              className="item"
              onClick={() => {
                go('list');
                setCat(c.id);
              }}
            >
              <Badge item={c} />
              <div className="grow">
                <Line name={c.name}>{euro(c.amount)}</Line>
                <progress max={expenses} value={c.amount} />
              </div>
            </button>
          ))}
        {!expenses && <Empty icon={ChartPie} title="Nessuna spesa prevista" />}
        <Line name="Totale con scadenze">{euro(expenses)}</Line>
      </article>
      <article>
        <h2>Andamento delle uscite</h2>
        <div className="bars">
          {(() => {
            const data = Array.from({ length: 6 }, (_, i) => shift(m, i - 5)).map((x) => [
              x,
              sum(paid.filter((r) => month(r.d) === x && r.kind === 'out')),
            ]);
            return data.map(([x, v]) => (
              <button key={x} title={euro(v)} onClick={() => setM(x)}>
                <span
                  style={{ height: Math.max(3, (120 * v) / Math.max(1, ...data.map((a) => a[1]))) }}
                />
                {labelMonth(x).slice(0, 3)}
              </button>
            ));
          })()}
        </div>
        <Line name="Uscite confermate">{euro(spent)}</Line>
        <Line name="Entrate attese">{euro(sum(pending.filter((r) => r.kind === 'in')))}</Line>
        <Line name="Saldo previsto">{euro(sum(list.filter((r) => r.kind === 'in')) - expenses)}</Line>
      </article>
    </div>
  );
  const amort = (
    <article>
      <small>Quote del mese</small>
      <h1>{euro(sum(shares, (r) => r.quota))}</h1>
      <p>
        Distribuisci il costo di un acquisto su più mesi. L’addebito resta intero nella data del
        pagamento. È una ripartizione personale, senza valore fiscale.
      </p>
      {shares.map((r) => (
        <button className="item" key={r.id + r.d} onClick={() => add({ r })}>
          <Badge item={db[r.cat]} />
          <span className="grow">
            <b>{r.name}</b>
            <small>
              Quota {r.number} di {r.span} · {euro(r.amount)}
            </small>
          </span>
          <span className="value">
            <b>{euro(r.quota)}</b>
            <small>Resta {euro(r.left)}</small>
          </span>
        </button>
      ))}
      <button className="soft" onClick={() => add({ span: 12 })}>
        <Plus />
        Ripartisci una spesa
      </button>
    </article>
  );
  const taxes = <TaxSummary {...{ tax, result, year, open, euro, paid }} />;
  const screens = { home, calendar, accounts, list: history, analysis, plans, amort, tax: taxes };
  return (
    <div
      className="shell"
      onTouchStart={(e) => {
        const p = e.touches[0];
        gesture.current = { x: p.clientX, y: p.clientY, plus: e.target.closest('.fab') };
      }}
      onTouchEnd={gestures}
    >
      <aside>
        {logo}
        <div className="navgroup">
          {sections.map(([key, I, n]) => (
            <button key={key} className={key === page ? 'active' : ''} onClick={() => go(key)}>
              <I />
              {n}
            </button>
          ))}
        </div>
        <div className="bottom">
          <button onClick={() => open('settings')}>
            <Settings2 />
            Impostazioni
          </button>
          {space}
        </div>
      </aside>
      <main>
        <header className="mobile">
          {logo}
          <div>
            {space}
            {settings}
          </div>
        </header>
        {demo && (
          <button className="demo" onClick={() => change(localStorage.getItem('moka-space') || 'me')}>
            Dati di esempio · Esci dalla prova <X size={17} />
          </button>
        )}
        <header className={'toolbar ' + (page === 'home' ? 'primary' : '')}>
          <h1>{page === 'home' ? 'Panoramica' : sections.find((s) => s[0] === page)[2]}</h1>
          {dateBar}
          <button className="solid desktop" onClick={() => add()}>
            <Plus /> Nuovo movimento
          </button>
        </header>
        {screens[page]}
        <footer>
          <button onClick={() => open('settings')}>
            {prefs ? <Cloud /> : <Smartphone />}
            {prefs ? syncState || 'Cloud' : demo ? 'Modalità prova' : 'Salvato sul dispositivo'}
          </button>
          {month(today()) !== m && page !== 'accounts' && (
            <button
              onClick={() => {
                setM(month(today()));
                setDay('');
              }}
            >
              Oggi
            </button>
          )}
        </footer>
      </main>
      <nav>
        {nav.map(([key, I, n], i) => (
          <React.Fragment key={key}>
            {i === 2 && (
              <button className="fab" aria-label="Nuovo movimento" onClick={() => add()}>
                <Plus size={30} />
              </button>
            )}
            <button className={page === key ? 'active' : ''} onClick={() => go(key)}>
              <I />
              {n}
            </button>
          </React.Fragment>
        ))}
      </nav>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {modal && (
        <Dialogs
          key={modal.name}
          {...{
            scope,
            scopeName,
            db,
            accounts,
            cats,
            modal,
            close,
            show,
            save,
            open,
            go,
            add,
            m,
            setM,
            setDay,
            year,
            tax,
            change,
            replace,
            prefs,
            syncState,
            toast,
            refresh,
            configure,
          }}
        />
      )}
    </div>
  );
}

function Dialogs(props) {
  const {
    scope,
    scopeName,
    db,
    accounts,
    cats,
    modal,
    close,
    show,
    save,
    open,
    go,
    add,
    m,
    setM,
    setDay,
    year,
    tax,
    change,
    replace,
    prefs,
    syncState,
    toast,
    refresh,
    configure,
  } = props;
  const { r, name } = modal;
  const [y, yearSet] = useState(+year);
  const [mode, pick] = useState(modal.series ? 'series' : r?.every ? 'choose' : 'one');
  const [label, rename] = useState(r?.name || ''),
    [color, recolor] = useState(r?.color ?? 0),
    [icon, reicon] = useState(r?.icon || (name === 'account' ? 'bank' : 'tag')),
    [balance, setBal] = useState(decimal(r?.balance || 0));
  const [error, warn] = useState('');
  const isAccount = name === 'account';
  const panel = (title, body) => (
    <Sheet title={title} close={close}>
      {body}
    </Sheet>
  );
  if (name === 'entry') {
    if (mode === 'choose')
      return panel(
        r.name,
        <div className="stack">
          <p>
            {times(r)} · {money(r.amount)} · {short(r.d)}
          </p>
          <button className="solid" onClick={() => pick('one')}>
            Modifica solo questa data
          </button>
          <button className="soft" onClick={() => pick('series')}>
            Modifica la serie
          </button>
          <button
            className="danger"
            onClick={() =>
              save(
                [{ id: statusKey(r.id, r.d), parent: r.id, group: 'status', d: r.d, skip: true }],
                'Scadenza rimossa',
              )
            }
          >
            Salta questa data
          </button>
        </div>,
      );
    return panel(
      mode === 'series' ? 'Modifica serie' : r ? 'Modifica movimento' : 'Nuovo movimento',
      <Editor {...props} mode={mode} />,
    );
  }
  if (name === 'date')
    return panel(
      'Scegli il periodo',
      <>
        <header>
          <button className="circle" onClick={() => yearSet(Math.max(1900, y - 1))}>
            <ChevronLeft />
          </button>
          <h2>{y}</h2>
          <button className="circle" onClick={() => yearSet(Math.min(2199, y + 1))}>
            <ChevronRight />
          </button>
        </header>
        <div className="months">
          {Array.from({ length: 12 }, (_, i) => y + '-' + pad(i + 1)).map((x) => (
            <button
              key={x}
              className={x === m ? 'solid' : 'soft'}
              onClick={() => {
                setM(x);
                setDay('');
                close();
              }}
            >
              {labelMonth(x).split(' ')[0]}
            </button>
          ))}
        </div>
        <button
          className="link"
          onClick={() => {
            setM(month(today()));
            setDay('');
            close();
          }}
        >
          Torna a oggi
        </button>
      </>,
    );
  if (name === 'category' || isAccount) {
    const used = r && rows(db, 'entry').some((a) => [a.cat, a.acc, a.to].includes(r.id));
    return panel(
      (r ? 'Modifica ' : 'Nuov' + (isAccount ? 'o ' : 'a ')) + (isAccount ? 'conto' : 'categoria'),
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim() || !Number.isFinite(cents(balance)))
            return warn('Controlla nome e importo.');
          if (
            (isAccount ? accounts : cats).some(
              (a) => a.name.toLowerCase() === label.trim().toLowerCase() && a.id !== r?.id,
            )
          )
            return warn('Nome già utilizzato.');
          save([
            {
              id: r?.id || uid(),
              name: label.trim(),
              group: name,
              icon,
              color,
              balance: cents(balance),
            },
          ]);
        }}
      >
        <Field
          label="Nome"
          inputMode="text"
          value={label}
          set={rename}
          placeholder={isAccount ? 'Es. Conto corrente' : 'Es. Animali'}
          required
          maxLength={45}
        />
        {isAccount && (
          <>
            <Field label="Saldo iniziale (€)" value={balance} set={setBal} />
            <small>
              Importo prima dei movimenti registrati. Usa un soprannome e lascia fuori numeri di carta e
              IBAN.
            </small>
          </>
        )}
        <div className="choices">
          {Object.entries(icons)
            .filter(
              ([k]) => k !== 'move' && (!isAccount || ['card', 'cash', 'bank', 'wallet'].includes(k)),
            )
            .map(([k, I]) => (
              <button
                aria-label={k}
                type="button"
                className={'circle ' + (icon === k ? 'picked' : '')}
                key={k}
                onClick={() => reicon(k)}
              >
                <I />
              </button>
            ))}
        </div>
        <div className="choices">
          {colors.map((c, i) => (
            <button
              type="button"
              key={c}
              aria-label={'Colore ' + (i + 1)}
              style={{ background: c }}
              className="circle"
              onClick={() => recolor(i)}
            >
              {color === i && <Check />}
            </button>
          ))}
        </div>
        {error && <small className="late">{error}</small>}
        <button className="solid">Salva</button>
        {r &&
          (used ? (
            <small>Per eliminare questa voce, sposta prima i suoi movimenti.</small>
          ) : (
            <button
              className="danger"
              type="button"
              onClick={() => {
                if ((isAccount ? accounts : cats).length <= 1) return warn('Mantieni almeno una voce.');
                if (confirm('Eliminare ' + r.name + '?')) save([{ ...r, deleted: true }], 'Eliminato');
              }}
            >
              <Trash2 />
              Elimina
            </button>
          ))}
      </form>,
    );
  }
  if (name === 'tax') return panel('Previsione ' + year, <TaxForm {...props} />);
  if (name === 'bank') return panel('Importa dalla banca', <Bank {...props} />);
  if (name === 'spaces')
    return panel(
      'I tuoi spazi',
      <div className="stack">
        {[
          ['me', UserRound, 'Personale'],
          ['family', Users, 'Famiglia'],
          ['demo', Sun, 'Esempio'],
        ].map(([key, I, title]) => (
          <button key={key} className="item" onClick={() => change(key)}>
            <I />
            <b className="grow">{title}</b>
            {scope === key ? <Check /> : <ChevronRight />}
          </button>
        ))}
        <p>
          Ogni spazio ha conti, movimenti e imposte separati. In Famiglia puoi scambiare un archivio
          cifrato o collegare due telefoni allo stesso cloud.
        </p>
        {scope !== 'demo' && (
          <button className="soft" onClick={() => open('settings')}>
            Backup e condivisione
          </button>
        )}
      </div>,
    );
  if (name === 'cloud') return panel('Cloud · ' + scopeName, <CloudPanel {...props} />);
  if (name === 'backup' || name === 'restore')
    return panel(
      name === 'backup' ? 'Esporta copia cifrata' : 'Importa copia cifrata',
      <Archive {...props} />,
    );
  return panel(
    'Impostazioni',
    <div className="settings">
      <button className="item" onClick={() => open('spaces')}>
        <Users />
        Spazio · {scopeName}
        <ChevronRight />
      </button>
      {scope !== 'demo' && (
        <>
          <button className="item" onClick={() => open('cloud')}>
            <Cloud />
            {prefs ? syncState || 'Cloud' : 'Collega il cloud'}
            <ChevronRight />
          </button>
          <button className="item" onClick={() => open('backup')}>
            <Download />
            Esporta copia cifrata
            <ChevronRight />
          </button>
          <button className="item" onClick={() => open('restore')}>
            <Upload />
            Importa copia cifrata
            <ChevronRight />
          </button>
          <button className="item" onClick={() => open('bank')}>
            <FileSpreadsheet />
            Importa estratto CSV
            <ChevronRight />
          </button>
        </>
      )}
      <button className="item" onClick={() => go('list')}>
        <ReceiptText />
        Tutti i movimenti
        <ChevronRight />
      </button>
      <div className="hint">
        <b>Due gesti veloci</b>
        <p>
          Scorri a destra o sinistra per cambiare mese. Trascina il + verso l’alto per segnare una
          spesa. Tocca il cerchio accanto alla voce per confermarla o riaprirla.
        </p>
      </div>
      <details>
        <summary>Installa sul telefono</summary>
        <p>
          Su iPhone apri il link con Safari, scegli Condividi e Aggiungi alla schermata Home. Su Android
          usa il menu di Chrome e scegli Aggiungi a schermata Home o Installa app. Apri dall’icona prima
          di inserire dati.
        </p>
      </details>
      <p>
        I dati locali sono su questo browser, in chiaro sul dispositivo. Proteggilo con il blocco
        schermo. Se cancelli i dati del sito puoi perderli. Esporta copie regolari.
      </p>
    </div>,
  );
}
function Archive({ modal, scope, scopeName, db, close, replace, toast }) {
  const [pass, set] = useState(''),
    [file, choose] = useState(),
    [error, say] = useState(''),
    [busy, wait] = useState(false);
  const importing = modal.name === 'restore';
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        try {
          if (importing) {
            const data = await restore(file, pass, scope);
            if (
              !confirm(
                'Unire questa copia a ' +
                  scopeName +
                  '? Per le modifiche alla stessa voce prevale la più recente.',
              )
            )
              return;
            if (!replace(merge(readCache(scope), data))) return;
            toast('Copia importata');
          } else await backup(db, pass, scope);
          close();
        } catch (e) {
          say(
            e.message === 'space'
              ? 'Seleziona lo stesso spazio della copia.'
              : 'Controlla il file e la frase segreta.',
          );
        } finally {
          wait(false);
        }
      }}
    >
      <p>
        Spazio {scopeName}.{' '}
        {importing
          ? 'Scegli il file Moka da unire.'
          : 'Conserva la frase separatamente. Senza di essa non potrai recuperare il file.'}{' '}
        {scope === 'family' &&
          'Per condividere, usa Famiglia su entrambi i telefoni. Scambiatevi il file e la frase con due canali diversi. Ripetete dopo le modifiche o collegate il cloud.'}
      </p>
      {importing && <input type="file" required onChange={(e) => choose(e.target.files[0])} />}
      <Field
        label="Frase segreta · almeno 12 caratteri"
        type="password"
        autoComplete="off"
        inputMode="text"
        placeholder=""
        value={pass}
        set={set}
        minLength={12}
        required
      />
      {error && <small className="late">{error}</small>}
      <button disabled={busy} className="solid">
        {importing ? 'Unisci copia' : 'Scarica copia'}
      </button>
    </form>
  );
}
function Editor({ modal, db, accounts, cats, save, mode, setM, setDay }) {
  const r = modal.r,
    series = mode === 'series',
    single = r?.every && !series;
  const [kind, type] = useState(r?.kind || modal.kind || 'out'),
    [value, amount] = useState(r ? decimal(r.amount) : ''),
    [name, rename] = useState(r?.name || ''),
    [note, write] = useState(r?.note || '');
  const [cat, category] = useState(
      r?.cat ||
        (localStorage.getItem('moka-lastcat') &&
          cats.find((a) => a.id === localStorage.getItem('moka-lastcat'))?.id) ||
        cats[1]?.id ||
        cats[0].id,
    ),
    [acc, account] = useState(r?.acc || accounts[0].id),
    [to, dest] = useState(r?.to || accounts.find((a) => a.id !== acc)?.id || '');
  const [start, when] = useState(single ? r.d : r?.start || modal.start),
    [end, until] = useState(series ? r.end || '' : '');
  const [done, check] = useState(r?.done ?? (!modal.repeat && start <= today())),
    [every, period] = useState(series ? r.every : modal.repeat ? 1 : 0),
    [unit, interval] = useState(r?.unit || 'month'),
    [span, split] = useState(r?.span || modal.span || 1),
    [error, warn] = useState('');
  const move = kind === 'move',
    income = kind === 'in';
  const statuses = rows(db, 'status').filter((s) => s.parent === r?.id);
  const skip = { group: 'status', parent: r?.id, d: r?.d, id: statusKey(r?.id, r?.d), skip: true };
  const remove = () => {
    if (
      confirm(
        series ? 'Eliminare tutta la serie, anche le date già pagate?' : 'Eliminare questo movimento?',
      )
    )
      save(single ? [skip] : [{ ...r, deleted: true }], 'Eliminato');
  };
  function submit(e) {
    e.preventDefault();
    const n = cents(value);
    if (!Number.isFinite(n) || n <= 0)
      return warn('Inserisci un importo positivo, con massimo due decimali.');
    if (move && (!to || to === acc)) return warn('Scegli due conti diversi.');
    if ((every !== 0 && !(+every >= 1)) || (+span < 1 && kind === 'out'))
      return warn('Controlla il periodo.');
    if (every && end && end < start) return warn('La fine precede la prima data.');
    if (
      series &&
      statuses.some((s) => s.done) &&
      (r.every !== +every ||
        r.unit !== unit ||
        r.start !== start ||
        (end && statuses.some((s) => s.done && s.d > end))) &&
      !confirm(
        'Cambiando calendario, i pagamenti che non coincidono più con una scadenza usciranno dai saldi. Continuare?',
      )
    )
      return;
    const id = r && !single ? r.id : uid();
    const item = {
      id,
      group: 'entry',
      kind,
      name: name.trim() || (move ? 'Giroconto' : income ? 'Entrata' : db[cat].name),
      cat: move ? '' : cat,
      amount: n,
      acc,
      to: move ? to : '',
      start,
      end: every ? end : '',
      every: +every,
      unit,
      span: kind === 'out' ? +span : 1,
      note,
    };
    const batch = [item];
    if (single) batch.push(skip);
    if (!series) {
      if (r && !single && start !== r.start)
        batch.push({ ...skip, d: r.start, id: statusKey(id, r.start) });
      batch.push({ id: statusKey(id, start), parent: id, group: 'status', d: start, done });
    }
    if (!move && !income) localStorage.setItem('moka-lastcat', cat);
    if (!series && start !== r?.d) {
      setM(month(start));
      setDay('');
    }
    save(
      batch,
      r
        ? 'Modifica salvata'
        : kind === 'out'
          ? 'Spesa aggiunta'
          : income
            ? 'Entrata aggiunta'
            : 'Giroconto aggiunto',
    );
  }
  const options = accounts.map((a) => [a.id, a.name]);
  return (
    <form className="stack" onSubmit={submit}>
      <Seg
        value={kind}
        set={type}
        items={[
          ['out', 'Spesa'],
          ['in', 'Entrata'],
          ['move', 'Giroconto'],
        ]}
      />
      <div className="amount">
        <input
          autoFocus={!r}
          required
          aria-label="Importo in euro"
          inputMode="decimal"
          placeholder="0,00"
          value={value}
          onChange={(e) => amount(e.target.value)}
        />
        <b>€</b>
      </div>
      <input
        aria-label="Descrizione"
        placeholder={move ? 'Giroconto' : income ? 'Es. Stipendio' : 'Per cosa? (facoltativo)'}
        value={name}
        onChange={(e) => rename(e.target.value)}
        maxLength={90}
      />
      <div className="pair">
        {!move && (
          <Option
            label="Categoria"
            items={cats.map((a) => [a.id, a.name])}
            value={cat}
            set={category}
          />
        )}
        <Option label={move ? 'Da' : 'Conto'} items={options} value={acc} set={account} />
        {move && <Option label="A" items={options} value={to} set={dest} />}
      </div>
      <Field
        label={every ? 'Prima data' : 'Data'}
        type="date"
        inputMode="none"
        required
        min="1900-01-01"
        max="2199-12-31"
        value={start}
        set={(s) => {
          when(s);
          if (!r) check(!every && s <= today());
        }}
      />
      {!series && (
        <Toggle value={done} set={check}>
          {every
            ? 'Prima data già registrata'
            : income
              ? 'Già incassata'
              : move
                ? 'Già trasferito'
                : 'Già pagata'}
        </Toggle>
      )}
      {series && (
        <small>
          Le modifiche valgono anche per le scadenze passate della serie. Per fermare le successive,
          imposta la fine.
        </small>
      )}
      {!single && !series && (
        <Toggle value={every !== 0} set={(v) => period(v ? 1 : 0)}>
          Ripeti
        </Toggle>
      )}
      {every !== 0 && (
        <>
          <div className="pair">
            <Field type="number" label="Ogni" value={every} set={period} min="1" max="365" required />
            <Option
              label="Periodo"
              value={unit}
              set={interval}
              items={[
                ['day', 'Giorni'],
                ['week', 'Settimane'],
                ['month', 'Mesi'],
              ]}
            />
          </div>
          <Field
            type="date"
            label="Fine inclusa (facoltativa)"
            value={end}
            min={start}
            max="2199-12-31"
            set={until}
          />
          <small>Per una spesa annuale scegli 12 mesi. Le date successive restano da confermare.</small>
        </>
      )}
      {kind === 'out' && (
        <>
          <Toggle value={span !== 1} set={(v) => split(v ? 12 : 1)}>
            Ammortizza su più mesi
          </Toggle>
          {span !== 1 && (
            <Field
              type="number"
              min="2"
              max="600"
              required
              label="Mesi per ogni acquisto"
              value={span}
              set={split}
            />
          )}
        </>
      )}
      <details open={!!r?.note}>
        <summary>Note</summary>
        <textarea value={note} onChange={(e) => write(e.target.value)} maxLength={500} />
      </details>
      {error && <b className="late">{error}</b>}
      <button className="solid sticky">
        {r ? 'Salva modifiche' : income ? 'Salva entrata' : move ? 'Salva giroconto' : 'Salva spesa'}
      </button>
      {r && (
        <button type="button" className="danger" onClick={remove}>
          <Trash2 />
          {series ? 'Elimina serie' : 'Elimina movimento'}
        </button>
      )}
    </form>
  );
}

function TaxSummary({ tax: t, result: r, year, open, euro, paid }) {
  const edit = () => open('tax');
  return (
    <div className="grid">
      <article>
        <header>
          <h2>Fondo tasse · {year}</h2>
          <button className="link" onClick={edit}>
            {t ? 'Modifica' : 'Configura'}
          </button>
        </header>
        {!t ? (
          <Empty
            icon={Calculator}
            title="Quanto mettere da parte?"
            action="Crea la previsione"
            click={edit}
          >
            Usa gli incassi dell’anno scorso o un obiettivo di Quickfisco.
          </Empty>
        ) : (
          <>
            <small>Ancora da accantonare</small>
            <h1>{euro(r.gap)}</h1>
            <progress value={Math.min(r.goal, cents(t.saved))} max={r.goal || 1} />
            <Line name="Già da parte">{euro(cents(t.saved))}</Line>
            <Line name={t.target !== '' ? 'Obiettivo manuale' : 'Obiettivo stimato'}>
              {euro(r.goal)}
            </Line>
            <button className="soft" onClick={edit}>
              Aggiorna fondo
            </button>
          </>
        )}
        <p>Il fondo è un promemoria. Non sposta denaro tra i conti.</p>
      </article>
      <article>
        <h2>Stima forfettario</h2>
        {t && t.jobs.some((j) => j.income || j.last) ? (
          <>
            <Line name="Incassi previsti">{euro(r.gross)}</Line>
            <Line name="Reddito forfettario">{euro(r.base)}</Line>
            <Line name={'Imposta ' + (t.reduced && +year - Number(t.open) < 5 ? '5' : '15') + '%'}>
              {euro(r.tax)}
            </Line>
            <Line name="Contributi">{euro(r.social)}</Line>
            <Line name="Acconti già versati">{euro(cents(t.adv))}</Line>
            <Line name="Residuo stimato">{euro(Math.max(0, r.tax + r.social - cents(t.adv)))}</Line>
            {t.jobs.some((j) => !j.income) && (
              <p>Per le attività senza previsione si usano gli incassi dell’anno precedente.</p>
            )}
          </>
        ) : (
          <p>
            Inserisci il codice ATECO, l’anno di apertura e gli incassi. Puoi usare anche solo il totale
            residuo comunicato dal commercialista.
          </p>
        )}
        <small>
          Simulazione annuale, esclusi nuovi acconti, crediti e casi particolari. Verifica requisiti,
          aliquote e scadenze prima di pagare.
        </small>
        <p>
          <a href="https://app.quickfisco.it/tasse-scadenze" target="_blank" rel="noreferrer">
            Apri Quickfisco
          </a>
        </p>
        <details>
          <summary>Come funziona il calcolo</summary>
          <p>
            Per ogni attività moltiplichiamo gli incassi per il coefficiente. Calcoliamo l’imposta sulla
            somma, tolti i contributi obbligatori deducibili effettivamente versati nell’anno. Per la
            Gestione Separata applichiamo l’aliquota al reddito prima della deduzione, ipotizzando un
            unico inquadramento. Per altre casse o situazioni particolari inserisci i contributi a mano.
          </p>
          <a
            href="https://infoprecompilata.agenziaentrate.gov.it/portale/documents/d/guest/pf3_istruzioni_2026.pdf#page=45"
            target="_blank"
            rel="noreferrer"
          >
            Agenzia delle Entrate · quadro LM
          </a>
          <p>
            <a
              href="https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15153/Allegati/16573_Circolare-numero-8-del-03-02-2026.pdf#page=9"
              target="_blank"
              rel="noreferrer"
            >
              INPS · circolare 8/2026
            </a>
          </p>
        </details>
      </article>
    </div>
  );
}
function TaxForm({ tax, year: y, save, db }) {
  const [t, set] = useState(tax || blankTax(y)),
    [error, warn] = useState('');
  const update = (patch) => set({ ...t, ...patch });
  const has = t.jobs.some((j) => j.income || j.last);
  const field = (k, label, options = {}) => (
    <Field label={label} value={t[k]} set={(v) => update({ [k]: v })} {...options} />
  );
  function submit(e) {
    e.preventDefault();
    const amounts = [
      t.saved,
      t.target,
      t.adv,
      t.deduct,
      t.manual,
      ...t.jobs.flatMap((j) => [j.last, j.income]),
    ];
    if (amounts.some((v) => !Number.isFinite(cents(v)) || cents(v) < 0))
      return warn('Verifica gli importi. Usa solo numeri positivi.');
    if (!has && !t.target) return warn('Indica un obiettivo o gli incassi.');
    if (
      has &&
      (t.jobs.some((j) => !j.coef || +j.coef < 1 || +j.coef > 100) ||
        !t.rate ||
        !t.open ||
        (t.rate === 'manual' && !t.manual))
    )
      return warn('Completa anno, coefficienti e contributi.');
    if (has && estimate(t, y).gross > 8500000)
      return warn(
        'Sopra 85.000 € verifica la permanenza nel regime. Usa solo l’obiettivo manuale lasciando vuoti gli incassi.',
      );
    save([t]);
  }
  return (
    <form className="stack" onSubmit={submit}>
      {field('saved', 'Già da parte (€)')}
      {field('target', 'Obiettivo residuo da Quickfisco (€)', { placeholder: 'Facoltativo' })}
      <small>
        Se presente, questo importo sostituisce la stima come obiettivo, prima di sottrarre i risparmi.
      </small>
      <h3>Regime forfettario</h3>
      {field('open', 'Anno di apertura', { type: 'number', min: 1900, max: y, placeholder: y })}
      {t.open && +t.open <= +y && +y - Number(t.open) < 5 ? (
        <Toggle value={t.reduced} set={(v) => update({ reduced: v })}>
          Ho i requisiti per il 5%
        </Toggle>
      ) : (
        <small>
          Imposta al 15%. Il 5% richiede requisiti specifici e vale al massimo per i primi cinque anni
          fiscali.
        </small>
      )}
      {t.jobs.map((j, i) => {
        const change = (p) => update({ jobs: t.jobs.map((a, k) => (i === k ? { ...a, ...p } : a)) });
        return (
          <div className="hint stack" key={i}>
            <header>
              <b>Attività {i + 1}</b>
              {t.jobs.length > 1 && (
                <button
                  type="button"
                  className="link"
                  onClick={() => update({ jobs: t.jobs.filter((_, k) => i !== k) })}
                >
                  Rimuovi
                </button>
              )}
            </header>
            <div className="pair">
              <Field
                label="ATECO 2007"
                value={j.code}
                placeholder="Es. 74.10"
                inputMode="text"
                set={(v) => change({ code: v, coef: coefficient(v) })}
              />
              <Field
                label="Redditività %"
                type="number"
                min={1}
                max={100}
                value={j.coef}
                placeholder="%"
                set={(v) => change({ coef: v })}
              />
            </div>
            <Field
              label={'Incassi ' + (y - 1) + ' (€)'}
              value={j.last}
              set={(v) => change({ last: v })}
            />
            <Field
              label={'Previsione ' + y + ' (€)'}
              value={j.income}
              placeholder="Come l’anno scorso"
              set={(v) => change({ income: v })}
            />
          </div>
        );
      })}
      <small>
        Usa il codice corrispondente nella tabella 2007 del quadro LM. Controlla sempre il coefficiente
        suggerito.
      </small>
      <button
        type="button"
        className="link"
        onClick={() => update({ jobs: [...t.jobs, { code: '', coef: '', last: '', income: '' }] })}
      >
        + Altra attività
      </button>
      <Option
        label="Previdenza"
        value={t.rate}
        set={(v) => update({ rate: v })}
        items={[
          ['', 'Scegli'],
          ...(+y === 2026
            ? [
                ['26.07', 'Gestione Separata 26,07%'],
                ['24', 'Gestione Separata 24% · pensione o altra copertura'],
              ]
            : []),
          ['manual', 'Contributi manuali'],
        ]}
      />
      {t.rate === 'manual' && field('manual', 'Contributi totali stimati (€)')}
      {field('deduct', 'Contributi deducibili versati nell’anno (€)')}
      {field('adv', 'Acconti già pagati per questo anno (€)')}
      {error && <b className="late">{error}</b>}
      <button className="solid sticky">Salva previsione</button>
    </form>
  );
}
createRoot(document.getElementById('app')).render(<App />);
if ('serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      if (navigator.serviceWorker.controller)
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => {
            if (!document.querySelector('dialog[open]')) location.reload();
          },
          { once: true },
        );
      reg.update().catch(() => {});
    })
    .catch(() => console.warn('Offline non disponibile'));
