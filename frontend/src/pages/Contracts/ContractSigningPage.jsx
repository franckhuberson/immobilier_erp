import { useEffect, useRef, useState } from 'react';
import api from '../../services/api.js';

export default function ContractSigningPage({ token }) {
  const canvasRef = useRef(null);
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const drawing = useRef(false);

  useEffect(() => {
    api.get(`/contract-signatures/${token}`)
      .then((response) => setRequest(response.data.data || response.data))
      .catch((requestError) => setError(requestError.response?.data?.error || 'Lien de signature invalide ou expiré'));
  }, [token]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    const context = canvas.getContext('2d');
    context.scale(ratio, ratio);
    context.lineWidth = 2;
    context.lineCap = 'round';
    context.strokeStyle = '#173b56';
    return undefined;
  }, [request]);

  function getPoint(event) {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function startDrawing(event) {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drawing.current = true;
    const context = canvasRef.current.getContext('2d');
    const point = getPoint(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
  }

  function draw(event) {
    if (!drawing.current) return;
    const point = getPoint(event);
    const context = canvasRef.current.getContext('2d');
    context.lineTo(point.x, point.y);
    context.stroke();
  }

  function stopDrawing() {
    drawing.current = false;
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    const signatureImage = canvasRef.current.toDataURL('image/png');
    setSaving(true);
    try {
      const response = await api.post(`/contract-signatures/${token}/sign`, { signatureImage });
      setMessage(response.data.data?.message || 'Signature enregistrée avec succès.');
      setRequest(null);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Signature impossible');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="public-signing-page">
      <section className="public-signing-card">
        <p className="eyebrow">SIGNATURE NUMÉRIQUE SIGB</p>
        <h1>{request ? `Contrat ${request.reference}` : 'Signature du contrat'}</h1>
        {request && <p className="muted">Signataire : {request.signerName}. Étape : {request.role === 'client' ? 'signature client' : 'validation de la direction'}.</p>}
        {error && <p className="error public-signing-message">{error}</p>}
        {message && <p className="success public-signing-message">{message}</p>}
        {request && (
          <form onSubmit={submit}>
            <section className="public-contract-text" aria-label="Texte intégral du contrat">
              <div className="public-contract-text-head">
                <h2>Contrat à signer</h2>
                <span>{request.contractType}</span>
              </div>
              <pre>{request.contractText}</pre>
            </section>
            <label className="public-signing-label">Signature manuscrite</label>
            <canvas ref={canvasRef} className="public-signing-pad" onPointerDown={startDrawing} onPointerMove={draw} onPointerUp={stopDrawing} onPointerCancel={stopDrawing} />
            <div className="public-signing-actions">
              <button type="button" className="secondary" onClick={clearSignature}>Effacer</button>
              <button type="submit" className="primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Signer le contrat'}</button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
