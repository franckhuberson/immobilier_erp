import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function PropertyDetailPage({ onResult, onNavigate, page }) {
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const id = page?.split('/')[1] || window.location.pathname.split('/').pop();

  useEffect(() => {
    async function loadProperty() {
      setLoading(true);
      setError(null);
      try {
        console.log('📡 [loadProperty] ID:', id);
        const response = await api.get(`/properties/${id}`);
        
        let data = response.data;
        if (data && data.success) data = data.data;
        
        console.log('✅ [loadProperty] Données:', data);
        setProperty(data);
      } catch (err) {
        console.error('❌ [loadProperty] Erreur:', err);
        setError(err.response?.data?.error || 'Impossible de charger le bien');
        if (onResult) onResult(err.response?.data?.error || 'Bien introuvable');
      } finally {
        setLoading(false);
      }
    }
    
    if (id && id !== 'properties' && id !== 'undefined') {
      loadProperty();
    } else {
      setError('ID du bien invalide');
      setLoading(false);
    }
  }, [id]);

  const formatAmount = (amount) => {
    if (!amount) return '—';
    return `${Number(amount).toLocaleString('fr-FR')} F CFA`;
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('fr-FR');
  };

  const getStatusLabel = (status) => {
    return status === 'disponible' ? 'Disponible' : 
           status === 'non_disponible' ? 'Non disponible' : 
           status || '—';
  };

  const getObjectiveLabel = (objective) => {
    return objective === 'loue' ? 'À louer' :
           objective === 'en_vente' ? 'À vendre' :
           objective === 'en_travaux' ? 'En travaux' :
           objective || '—';
  };

  const getTypeLabel = (type) => {
    const labels = {
      appartement: 'Appartement', villa: 'Villa', terrain: 'Terrain',
      immeuble: 'Immeuble', magasin: 'Magasin', bureau: 'Bureau'
    };
    return labels[type] || type || '—';
  };

  const getCompositionLabel = (type) => {
    const labels = {
      studio: 'Studio', une_chambre_salon: '1 chambre-salon',
      deux_chambres_salon: '2 chambres-salon', trois_chambres_salon: '3 chambres-salon',
      quatre_chambres_salon: '4 chambres-salon', villa: 'Villa',
      terrain_nu: 'Terrain nu', maison_entiere: 'Maison entière',
      magasin: 'Magasin', bureau: 'Bureau'
    };
    return labels[type] || type || '—';
  };

  if (loading) return <Loading text="Chargement du bien..." />;
  if (error) return <Empty text={error} />;
  if (!property) return <Empty text="Bien non trouvé" />;

  const ownerName = property.owners ? 
    `${property.owners.first_name || ''} ${property.owners.last_name || ''}`.trim() : '—';
  
  const totalUnits = (property.property_units || []).reduce((sum, u) => sum + (u.quantity || 0), 0);
  const totalMonthlyRent = (property.property_units || []).reduce((sum, u) => sum + (Number(u.unit_amount) || 0) * (u.quantity || 0), 0);

  return (
    <section className="pd-page" style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Bouton retour */}
      <div style={{ marginBottom: '20px' }}>
        <button 
          onClick={() => onNavigate && onNavigate('properties')}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#e27459',
            fontWeight: '600',
            cursor: 'pointer',
            padding: '8px 0',
            fontSize: '14px'
          }}
        >
          ← Retour à la liste
        </button>
      </div>

      {/* En-tête */}
      <div style={{ 
        background: '#fff', 
        border: '1px solid #e5e1db', 
        borderRadius: '8px', 
        padding: '24px', 
        marginBottom: '20px' 
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ margin: '0 0 8px 0', fontSize: '24px' }}>
              {property.reference || '—'}
            </h1>
            <p style={{ margin: '0 0 4px 0', color: '#78838a' }}>
              Adresse : {property.address || '—'}
            </p>
            {property.ilot && <p style={{ margin: '0 0 4px 0', color: '#78838a' }}>Îlot: {property.ilot}</p>}
            {property.lot && <p style={{ margin: '0 0 4px 0', color: '#78838a' }}>Lot: {property.lot}</p>}
            {property.surface && <p style={{ margin: '0 0 4px 0', color: '#78838a' }}>Superficie: {property.surface} m²</p>}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{
              background: property.status === 'disponible' ? '#e8f5ed' : '#fff0ed',
              color: property.status === 'disponible' ? '#28714e' : '#a44231',
              borderRadius: '12px',
              padding: '4px 12px',
              fontSize: '11px',
              fontWeight: '700'
            }}>
              {getStatusLabel(property.status)}
            </span>
            <span style={{
              background: '#edf4f5',
              color: '#285c6d',
              borderRadius: '12px',
              padding: '4px 12px',
              fontSize: '11px',
              fontWeight: '700'
            }}>
              {getObjectiveLabel(property.objective)}
            </span>
            <span style={{
              background: '#fef3c7',
              color: '#92400e',
              borderRadius: '12px',
              padding: '4px 12px',
              fontSize: '11px',
              fontWeight: '700'
            }}>
              {getTypeLabel(property.property_type)}
            </span>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="pd-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '20px' }}>
        <div style={{ background: '#fff', border: '1px solid #e5e1db', borderRadius: '7px', padding: '16px' }}>
          <span style={{ color: '#738087', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>Propriétaire</span>
          <strong style={{ display: 'block', fontSize: '18px', margin: '8px 0 4px' }}>{ownerName}</strong>
          <small style={{ color: '#9aa3a7' }}>{property.owners?.phone || ''}</small>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e5e1db', borderRadius: '7px', padding: '16px', borderTop: '3px solid #63a17c' }}>
          <span style={{ color: '#738087', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>Total unités</span>
          <strong style={{ display: 'block', fontSize: '18px', margin: '8px 0 4px' }}>{totalUnits}</strong>
          <small style={{ color: '#9aa3a7' }}>dans ce bien</small>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e5e1db', borderRadius: '7px', padding: '16px', borderTop: '3px solid #e27459' }}>
          <span style={{ color: '#738087', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>Revenus mensuels</span>
          <strong style={{ display: 'block', fontSize: '18px', margin: '8px 0 4px' }}>{formatAmount(totalMonthlyRent)}</strong>
          <small style={{ color: '#9aa3a7' }}>estimation</small>
        </div>
      </div>

      {/* Compositions / Unités */}
      <div style={{ background: '#fff', border: '1px solid #e5e1db', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
        <h3 style={{ margin: '0 0 16px 0' }}>Compositions / Unités</h3>
        {(property.property_units || []).length > 0 ? (
          <div style={{ display: 'grid', gap: '10px' }}>
            {(property.property_units || []).map((unit) => (
              <div key={unit.id} className="pd-unit-row" style={{ 
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                background: '#f8f9fa', padding: '12px 14px', borderRadius: '6px', border: '1px solid #eeeae4'
              }}>
                <span style={{ fontWeight: '600' }}>{getCompositionLabel(unit.composition)}</span>
                <span>Quantité: {unit.quantity}</span>
                <span>Disponible: {unit.available_quantity}</span>
                <span style={{ fontWeight: '700', color: '#e27459' }}>{formatAmount(unit.unit_amount)} / unité</span>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: '#899398' }}>Aucune composition enregistrée</p>
        )}
      </div>

      {/* Contrats associés */}
      <div style={{ background: '#fff', border: '1px solid #e5e1db', borderRadius: '8px', padding: '20px' }}>
        <h3 style={{ margin: '0 0 16px 0' }}>📄 Contrats associés</h3>
        {(property.contracts || []).length > 0 ? (
          <div style={{ display: 'grid', gap: '10px' }}>
            {(property.contracts || []).map((contract) => (
              <div key={contract.id} className="pd-contract-row" style={{ 
                background: '#f8f9fa', padding: '12px 14px', borderRadius: '6px', border: '1px solid #eeeae4'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <strong>{contract.reference || contract.id}</strong>
                  <span style={{ fontSize: '12px' }}>{formatDate(contract.start_date)} → {formatDate(contract.end_date)}</span>
                </div>
                <p style={{ margin: '4px 0 0', color: '#59666b', fontSize: '13px' }}>
                  {contract.contract_type} · {formatAmount(contract.total_amount)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: '#899398' }}>Aucun contrat associé</p>
        )}
      </div>

      <style>{`
        @media (max-width: 720px) {
          .pd-metrics { grid-template-columns: 1fr; }
          .pd-unit-row { flex-direction: column; align-items: flex-start !important; gap: 4px; }
        }
        @media (max-width: 480px) {
          .pd-page { padding: 14px !important; }
        }
      `}</style>
    </section>
  );
}