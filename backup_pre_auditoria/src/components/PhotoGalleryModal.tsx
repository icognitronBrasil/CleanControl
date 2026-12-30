import React, { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Service } from '../types';
import { db } from '../lib/db';
import { Camera, Image as ImageIcon, Trash2, Upload, AlertCircle } from 'lucide-react';

interface PhotoGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: Service | null;
  onUpdate: () => void;
}

export function PhotoGalleryModal({ isOpen, onClose, service, onUpdate }: PhotoGalleryModalProps) {
  const [photos, setPhotos] = useState<{ type: 'before' | 'after', url: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (service && service.photos) {
      setPhotos(service.photos);
    } else {
      setPhotos([]);
    }
    setError('');
  }, [service]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) { // Limit to 2MB
      setError('A imagem é muito grande. O limite é 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        setLoading(true);
        const base64Str = event.target?.result as string;
        
        const newPhoto = { type, url: base64Str };
        const updatedPhotos = [...photos, newPhoto];
        
        if (service?.id) {
          await db.services.update(service.id, { photos: updatedPhotos });
          setPhotos(updatedPhotos);
          onUpdate();
        }
      } catch (err) {
        console.error(err);
        setError('Erro ao salvar foto.');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = async (index: number) => {
    if (!service?.id) return;
    try {
      setLoading(true);
      const updatedPhotos = [...photos];
      updatedPhotos.splice(index, 1);
      
      await db.services.update(service.id, { photos: updatedPhotos });
      setPhotos(updatedPhotos);
      onUpdate();
    } catch (err) {
      console.error(err);
      setError('Erro ao remover foto.');
    } finally {
      setLoading(false);
    }
  };

  const beforePhotos = photos.filter(p => p.type === 'before');
  const afterPhotos = photos.filter(p => p.type === 'after');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Galeria de Fotos do Serviço" size="lg">
      <div className="p-6 space-y-6">
        
        {error && (
          <div className="p-4 bg-red-900/20 backdrop-blur-md text-red-700 rounded-xl flex items-center gap-3 border border-red-200">
            <AlertCircle size={20} />
            <span className="font-bold">{error}</span>
          </div>
        )}

        {/* Section: ANTES */}
        <div className="bg-slate-700/60 backdrop-blur-md p-4 rounded-2xl border border-white/20">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-black text-white uppercase italic flex items-center gap-2">
              <Camera size={18} className="text-slate-300" /> Fotos de Antes
            </h4>
            <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95">
              <Upload size={14} /> Anexar
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e, 'before')} disabled={loading} />
            </label>
          </div>
          
          {beforePhotos.length === 0 ? (
            <div className="py-8 text-center border-2 border-dashed border-slate-300 rounded-xl text-slate-300">
              <ImageIcon size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-xs font-bold uppercase tracking-widest">Nenhuma foto registrada</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {beforePhotos.map((photo, idx) => (
                <div key={idx} className="relative group rounded-xl overflow-hidden border-2 border-white/20 aspect-square">
                  <img src={photo.url} alt="Antes" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => removePhoto(photos.indexOf(photo))}
                    className="absolute top-2 right-2 bg-red-600 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 shadow-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section: DEPOIS */}
        <div className="bg-emerald-900/20 backdrop-blur-md p-4 rounded-2xl border border-emerald-100">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-black text-emerald-800 uppercase italic flex items-center gap-2">
              <Camera size={18} className="text-emerald-400" /> Fotos de Depois
            </h4>
            <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95">
              <Upload size={14} /> Anexar
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e, 'after')} disabled={loading} />
            </label>
          </div>
          
          {afterPhotos.length === 0 ? (
            <div className="py-8 text-center border-2 border-dashed border-emerald-200 rounded-xl text-emerald-400">
              <ImageIcon size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-xs font-bold uppercase tracking-widest">Nenhuma foto registrada</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {afterPhotos.map((photo, idx) => (
                <div key={idx} className="relative group rounded-xl overflow-hidden border-2 border-emerald-200 aspect-square">
                  <img src={photo.url} alt="Depois" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => removePhoto(photos.indexOf(photo))}
                    className="absolute top-2 right-2 bg-red-600 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 shadow-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </Modal>
  );
}
