import React, { useEffect, useMemo, useState } from 'react';
import { Bot, ShoppingBag, Send, Utensils, MapPin, Plus, CheckCircle2, Sparkles } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const money = n => `₹${Number(n || 0).toFixed(0)}`;

export default function App() {
  const [restaurants,setRestaurants] = useState([]);
  const [selected,setSelected] = useState(null);
  const [menu,setMenu] = useState([]);
  const [cart,setCart] = useState(null);
  const [messages,setMessages] = useState([{role:'assistant',text:'Vanakkam! I’m Twiggy Genie. Tell me what you feel like eating, or explore restaurants below.'}]);
  const [input,setInput] = useState('');
  const [activity,setActivity] = useState('Ready to help');
  const [loading,setLoading] = useState(false);

  useEffect(() => { fetch(`${API}/api/restaurants`).then(r=>r.json()).then(setRestaurants).catch(()=>setActivity('Backend not connected — start Spring Boot on port 8080.')); }, []);
  async function loadMenu(r) {
    setSelected(r); setActivity(`Tool call: get_menu(${r.id})`);
    const data = await fetch(`${API}/api/restaurants/${r.id}/menu`).then(x=>x.json());
    setMenu(data); setMessages(m=>[...m,{role:'assistant',text:`Here is the menu at ${r.name}. Choose a dish to add it to your cart.`}]);
  }
  async function addDish(dish) {
    try {
      let current = cart;
      if (!current || current.restaurantId !== selected.id) {
        setActivity(`Tool call: create_cart(${selected.id})`);
        current = await fetch(`${API}/api/carts`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({restaurantId:selected.id})}).then(r=>r.json());
      }
      setActivity(`Tool call: add_to_cart(${dish.id}, 1)`);
      current = await fetch(`${API}/api/carts/${current.id}/items`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dishId:dish.id,quantity:1})}).then(r=>r.json());
      setCart(current); setMessages(m=>[...m,{role:'assistant',text:`Added ${dish.name} to your cart.`}]);
    } catch { setActivity('Could not add item. Check that backend is running.'); }
  }
  async function sendMessage(e) {
    e.preventDefault(); if(!input.trim()) return;
    const q=input.trim(); setInput(''); setMessages(m=>[...m,{role:'user',text:q}]); setLoading(true);
    try {
      const data=await fetch(`${API}/api/restaurants?q=${encodeURIComponent(q)}`).then(r=>r.json());
      setRestaurants(data);
      setMessages(m=>[...m,{role:'assistant',text:data.length?`I found ${data.length} matching restaurant(s). Select one to view its menu.`:'I could not find a match. Try “South Indian”, “Dosa” or “Healthy”.'}]);
      setActivity('Tool call: search_restaurants');
    } catch { setMessages(m=>[...m,{role:'assistant',text:'I cannot reach the commerce API. Start the backend and try again.'}]); }
    setLoading(false);
  }
  async function checkout() {
    if(!cart?.id) return;
    setActivity('Tool call: place_order');
    try {
      const order=await fetch(`${API}/api/orders`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cartId:cart.id})}).then(r=>r.json());
      setMessages(m=>[...m,{role:'assistant',text:`Order confirmed! Your order ID is ${order.id}. Current status: ${order.status}.`}]);
      setActivity(`Order ${order.id} confirmed`); setCart(null);
    } catch { setActivity('Checkout failed. Make sure your cart has items.'); }
  }

  return <div className="shell">
    <header><div className="brand"><div className="logo"><Sparkles size={22}/></div><div><b>Twiggy Genie</b><small>AI-powered food ordering</small></div></div><div className="online"><span/> Commerce API demo</div></header>
    <main>
      <section className="hero"><div><div className="eyebrow">YOUR PERSONAL FOOD GENIE</div><h1>Cravings, meet<br/><em>your match.</em></h1><p>Find a favourite, explore menus and build your cart with a little help from AI.</p></div><div className="hero-art"><div className="plate">🍜</div><span className="float f1">🥟</span><span className="float f2">🥗</span><span className="float f3">✨</span></div></section>
      <div className="grid" style={{ alignItems: 'start' }}>
        <section className="panel chat">
          <div className="panel-head"><div className="head-icon"><Bot/></div><div><b>Chat with Genie</b><small>Tell me what you're craving</small></div></div>
          <div className="activity"><span className="pulse"/> {activity}</div>
          <div className="messages">{messages.map((m,i)=><div key={i} className={`msg ${m.role}`}><div className="avatar">{m.role==='assistant'?<Bot size={16}/>: 'You'}</div><div>{m.text}</div></div>)}{loading&&<div className="msg assistant">Searching…</div>}</div>
          <form className="composer" onSubmit={sendMessage}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Try “South Indian” or “Dosa”…"/><button aria-label="Send"><Send size={18}/></button></form>
          <div className="suggestions"><button onClick={()=>setInput('South Indian')}>South Indian</button><button onClick={()=>setInput('Dosa')}>Dosa</button><button onClick={()=>setInput('Healthy')}>Healthy</button></div>
        </section>
        <section className="panel explore">
          <div className="panel-head"><div className="head-icon"><Utensils/></div><div><b>Restaurants</b><small>{restaurants.length} places to explore</small></div></div>
          <div className="restaurant-list">{restaurants.map(r=><button className={`restaurant ${selected?.id===r.id?'chosen':''}`} key={r.id} onClick={()=>loadMenu(r)}><div className="food-thumb">{r.cuisine?.toLowerCase().includes('healthy')?'🥗':r.cuisine?.toLowerCase().includes('south')?'🥞':'🍽️'}</div><div className="rest-info"><b>{r.name}</b><small><MapPin size={12}/> {r.city} · {r.cuisine}</small><small>⭐ {r.rating} · {r.is_open?'Open':'Closed'}</small></div><span className="arrow">›</span></button>)}</div>
          {selected&&<div className="menu"><h3>{selected.name} menu</h3>{menu.map(d=><div className="dish" key={d.id}><div><b>{d.name}</b><small>{d.description}</small><strong>{money(d.price)}</strong></div><button onClick={()=>addDish(d)}><Plus size={16}/> Add</button></div>)}</div>}
        </section>
        <section className="panel cart-panel">
          <div className="panel-head"><div className="head-icon"><ShoppingBag/></div><div><b>Your cart</b><small>Live cart summary</small></div></div>
          {!cart?.items?.length?<div className="empty"><div>🛍️</div><b>Your cart is waiting</b><small>Add a dish from any restaurant to get started.</small></div>:<><div className="cart-items">{cart.items.map(i=><div className="cart-row" key={i.dishId}><span>{i.name} × {i.quantity}</span><b>{money(i.lineTotal)}</b></div>)}</div><div className="total"><span>Total</span><b>{money(cart.total)}</b></div><button className="checkout" onClick={checkout}>Place order <span>→</span></button></>}
          <div className="secure"><CheckCircle2 size={14}/> Demo checkout · no payment collected</div>
        </section>
      </div>
    </main>
    <footer>Built for the India AI Open · Twiggy Genie <span>Food ordering, made conversational.</span></footer>
  </div>;
}
