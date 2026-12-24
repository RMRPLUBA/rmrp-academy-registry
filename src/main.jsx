import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { Shield, Search, LockKeyhole, Plus, Pencil, Trash2, LogOut, X, Users, GraduationCap, UserRound } from "lucide-react";
import "./style.css";

const ranks = ["Рядовой","Младший сержант","Сержант","Старший сержант","Старшина","Прапорщик","Старший прапорщик","Младший лейтенант","Лейтенант","Старший лейтенант","Капитан","Майор","Подполковник","Полковник"];
const kinds = ["Курсант", "Сотрудник Академии войск Национальной гвардии"];
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function App() {
  const [records, setRecords] = useState([]);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("Все");
  const [admin, setAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({first_name:"", last_name:"", game_number:"", rank:ranks[0], person_type:kinds[0], accepted_on:new Date().toISOString().slice(0,10)});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function load() {
    if (!supabase) return;
    const { data, error } = await supabase.from("personnel").select("*").order("accepted_on", {ascending:false});
    if (error) setNotice(error.message); else setRecords(data || []);
  }
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setAdmin(!!data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, session) => setAdmin(!!session));
    load();
    return () => subscription.unsubscribe();
  }, []);
  const filtered = useMemo(() => records.filter(r => {
    const q = query.trim().toLocaleLowerCase("ru");
    const matches = !q || `${r.first_name} ${r.last_name} ${r.game_number}`.toLocaleLowerCase("ru").includes(q);
    return matches && (kindFilter === "Все" || r.person_type === kindFilter);
  }), [records, query, kindFilter]);

  async function signIn(e) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); const {error} = await supabase.auth.signInWithPassword({email,password});
    setBusy(false); if (error) setNotice("Не удалось войти: " + error.message);
    else { setLoginOpen(false); setPassword(""); setNotice("Вход выполнен."); }
  }
  async function signOut() { await supabase.auth.signOut(); setAdmin(false); }
  function openNew() { setEditing("new"); setForm({first_name:"",last_name:"",game_number:"",rank:ranks[0],person_type:kinds[0],accepted_on:new Date().toISOString().slice(0,10)}); }
  function openEdit(r) { setEditing(r.id); setForm({first_name:r.first_name,last_name:r.last_name,game_number:r.game_number,rank:r.rank,person_type:r.person_type,accepted_on:r.accepted_on}); }
  async function save(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(form.game_number)) return setNotice("Игровой номер должен содержать ровно 6 цифр.");
    setBusy(true);
    const payload = {...form};
    const result = editing === "new"
      ? await supabase.from("personnel").insert(payload)
      : await supabase.from("personnel").update(payload).eq("id", editing);
    setBusy(false);
    if (result.error) setNotice("Ошибка сохранения: " + result.error.message);
    else { setEditing(null); setNotice("Запись сохранена."); await load(); }
  }
  async function remove(record) {
    const fullName = `${record.last_name} ${record.first_name}`;
    if (!confirm(`Удалить из реестра: ${fullName} (${record.game_number})?\n\nЗапись будет удалена без возможности восстановления.`)) return;
    setBusy(true);
    const {error} = await supabase.from("personnel").delete().eq("id",record.id);
    setBusy(false);
    if (error) setNotice("Не удалось удалить запись: " + error.message);
    else { setNotice(`Запись «${fullName}» удалена из реестра.`); await load(); }
  }
  const date = value => value ? new Date(value+"T00:00:00").toLocaleDateString("ru-RU") : "—";

  return <div className="app">
    <header className="hero"><div className="top"><div className="crest"><Shield size={27}/></div><div><div className="eyebrow">РМРП · СЕРВЕР «ЛУБЯНКА»</div><div className="org">НАЦИОНАЛЬНАЯ ГВАРДИЯ</div><div className="suborg">АКАДЕМИЯ ВОЙСК НАЦИОНАЛЬНОЙ ГВАРДИИ</div></div><button className="adminBtn" onClick={()=>admin?signOut():setLoginOpen(true)}>{admin?<><LogOut size={16}/> Выйти</>:<><LockKeyhole size={16}/> Администратор</>}</button></div>
      <div className="heroTitle"><div className="eyebrow">ЕДИНАЯ КАДРОВАЯ БАЗА</div><h1>Реестр личного состава</h1><p>Официальный список курсантов и сотрудников Академии</p></div>
    </header>
    <main>
      {!supabase && <div className="notice warning">Для подключения базы данных заполните <b>.env</b> по инструкции в README. Сейчас сайт работает в режиме предварительного просмотра.</div>}
      {notice && <div className="notice">{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}
      <section className="toolbar"><div className="search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Поиск по фамилии или игровому номеру"/></div>
        <select value={kindFilter} onChange={e=>setKindFilter(e.target.value)}><option>Все</option>{kinds.map(k=><option key={k}>{k}</option>)}</select>
        {admin && <button className="primary" onClick={openNew}><Plus size={17}/> Добавить запись</button>}
      </section>
      <section className="stats"><div className="stat"><Users/><div><b>{records.length}</b><span>Всего записей</span></div></div><div className="stat"><GraduationCap/><div><b>{records.filter(r=>r.person_type===kinds[0]).length}</b><span>Курсантов</span></div></div><div className="stat"><UserRound/><div><b>{records.filter(r=>r.person_type===kinds[1]).length}</b><span>Сотрудников Академии</span></div></div></section>
      <div className="tableWrap"><table><thead><tr><th>№</th><th>Фамилия и имя</th><th>Игровой номер</th><th>Категория</th><th>Звание</th><th>Дата принятия</th>{admin&&<th>Действия</th>}</tr></thead><tbody>
        {filtered.map((r,i)=><tr key={r.id}><td className="muted">{String(i+1).padStart(2,"0")}</td><td><b>{r.last_name} {r.first_name}</b></td><td className="number">{r.game_number}</td><td><span className={"pill "+(r.person_type===kinds[0]?"trainee":"staff")}>{r.person_type}</span></td><td>{r.rank}</td><td>{date(r.accepted_on)}</td>{admin&&<td><div className="actions"><button title="Редактировать" onClick={()=>openEdit(r)}><Pencil size={16}/></button><button title="Удалить" onClick={()=>remove(r)} disabled={busy} aria-label={`Удалить ${r.last_name} ${r.first_name}`}><Trash2 size={16}/></button></div></td>}</tr>)}
        {!filtered.length&&<tr><td colSpan={admin?7:6} className="empty">Записи не найдены</td></tr>}
      </tbody></table></div>
      <footer><span>АКАДЕМИЯ ВОЙСК НАЦИОНАЛЬНОЙ ГВАРДИИ</span><span>РМРП · ЛУБЯНКА</span></footer>
    </main>
    {loginOpen&&<div className="overlay"><form className="modal small" onSubmit={signIn}><button type="button" className="close" onClick={()=>setLoginOpen(false)}><X/></button><div className="modalIcon"><LockKeyhole/></div><h2>Вход администратора</h2><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Пароль<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="primary full" disabled={busy}>{busy?"Выполняется вход…":"Войти"}</button></form></div>}
    {editing!==null&&<div className="overlay"><form className="modal" onSubmit={save}><button type="button" className="close" onClick={()=>setEditing(null)}><X/></button><div className="eyebrow">УПРАВЛЕНИЕ ЛИЧНЫМ СОСТАВОМ</div><h2>{editing==="new"?"Новая запись":"Редактирование записи"}</h2><div className="formGrid"><label>Имя<input value={form.first_name} onChange={e=>setForm({...form,first_name:e.target.value})} required/></label><label>Фамилия<input value={form.last_name} onChange={e=>setForm({...form,last_name:e.target.value})} required/></label><label>Игровой номер (6 цифр)<input inputMode="numeric" maxLength="6" pattern="[0-9]{6}" value={form.game_number} onChange={e=>setForm({...form,game_number:e.target.value.replace(/\D/g,"").slice(0,6)})} required/></label><label>Категория<select value={form.person_type} onChange={e=>setForm({...form,person_type:e.target.value})}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label><label>Звание<select value={form.rank} onChange={e=>setForm({...form,rank:e.target.value})}>{ranks.map(r=><option key={r}>{r}</option>)}</select></label><label>Дата принятия<input type="date" value={form.accepted_on} onChange={e=>setForm({...form,accepted_on:e.target.value})} required/></label></div><div className="modalActions"><button type="button" className="secondary" onClick={()=>setEditing(null)}>Отмена</button><button className="primary" disabled={busy}>{busy?"Сохранение…":"Сохранить запись"}</button></div></form></div>}
  </div>;
}
createRoot(document.getElementById("root")).render(<App/>);