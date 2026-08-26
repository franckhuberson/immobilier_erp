import { useState } from 'react';
import api from '../../services/api.js';
import { authStore } from '../../store/auth.js';

export default function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ email: 'admin@immobilier.local', password: 'Admin123!' });
  const [error, setError] = useState(''); const [showPassword, setShowPassword] = useState(false);
  async function submit(event) { event.preventDefault(); try { const response = await api.post('/auth/login', form); authStore.setToken(response.data.data.token); api.defaults.headers.common.Authorization = `Bearer ${response.data.data.token}`; onLogin(response.data.data.user); } catch (requestError) { setError(requestError.response?.data?.error || 'Connexion impossible'); } }
  return <main className="login-shell"><section className="login-intro"><div className="brand-lockup light"><span className="brand-mark">IE</span><div><strong>Immobilier</strong><small>ERP GESTION</small></div></div><div className="intro-copy"><p className="eyebrow">PLATEFORME DE GESTION</p><h1>Vos opérations immobilières, enfin au même endroit.</h1></div></section><section className="login-panel"><form className="login-form" onSubmit={submit}><p className="eyebrow">ESPACE SÉCURISÉ</p><h2>Bon retour.</h2><label><span className="label-text">Adresse e-mail <b>*</b></span><input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label><span className="label-text">Mot de passe <b>*</b></span><span className="password-field"><input type={showPassword ? 'text' : 'password'} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>{showPassword ? '◉' : '◌'}</button></span></label>{error && <p className="error">{error}</p>}<button className="primary full">Ouvrir mon espace</button></form></section></main>;
}
