import React from 'react';
import { X, Eye, FileX } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ResumePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  url: string;
  name: string;
}

export function ResumePreviewModal({ isOpen, onClose, url, name }: ResumePreviewModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div key="resume-preview-container" className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div
            key="resume-preview-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div
            key="resume-preview-content"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative glass-card w-full max-w-6xl rounded-[2.5rem] border border-line shadow-2xl overflow-hidden flex flex-col h-[90vh] bg-paper"
          >
            <div className="p-6 border-b border-line bg-paper/50 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-accent/10 text-accent rounded-xl flex items-center justify-center shadow-lg shadow-accent/5">
                  <Eye size={20} />
                </div>
                <div>
                  <div className="mono-label text-accent mb-1">Document preview</div>
                  <h2 className="text-xl font-bold tracking-tight text-ink">{name}'s Resume</h2>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <a 
                  href={url} 
                  download 
                  className="px-4 py-2 bg-surface hover:bg-surface/80 text-ink rounded-xl text-xs font-bold transition-all"
                >
                  Download
                </a>
                <button onClick={onClose} className="p-2 hover:bg-accent/5 rounded-xl transition-all group">
                  <X size={20} className="text-ink group-hover:text-accent transition-colors" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-surface p-4 overflow-hidden relative">
              {(() => {
                const isInvalid = !url || 
                                  url.trim() === '' || 
                                  url === '/' || 
                                  url === 'null' || 
                                  url === 'undefined' ||
                                  // Block internal app routes
                                  url.startsWith('/dashboard') ||
                                  url.startsWith('/pipeline') ||
                                  url.startsWith('/jobs') ||
                                  url.startsWith('/clients') ||
                                  url.startsWith('/team') ||
                                  url.startsWith('/settings') ||
                                  // Block relative paths that are not uploads
                                  (url.startsWith('/') && !url.startsWith('/uploads/'));
                
                if (isInvalid) {
                  return (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-paper rounded-xl border border-line border-dashed">
                      <div className="w-16 h-16 bg-surface text-muted rounded-2xl flex items-center justify-center mb-4">
                        <FileX size={32} />
                      </div>
                      <h3 className="text-lg font-bold text-ink">No Document Found</h3>
                      <p className="text-sm text-muted mt-2 text-center max-w-md px-6">
                        No resume has been uploaded for this candidate yet.
                      </p>
                    </div>
                  );
                }

                const cleanUrl = url.split('?')[0];
                const extension = cleanUrl.split('.').pop()?.toLowerCase();
                const isImage = ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(extension || '');
                const isPDF = extension === 'pdf' || url.startsWith('blob:');

                if (isImage) {
                  return (
                    <div className="w-full h-full flex items-center justify-center bg-paper rounded-xl border border-line overflow-auto p-4">
                      <img 
                        src={url} 
                        alt={name} 
                        className="max-w-full max-h-full object-contain shadow-lg rounded-lg"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          // If image fails to load, it might be because it's actually a PDF or other file with wrong extension
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  );
                }

                if (isPDF) {
                  return (
                    <iframe 
                      src={`${url}#toolbar=0`}
                      className="w-full h-full rounded-xl border border-line bg-paper shadow-inner"
                      title="Resume Preview"
                    />
                  );
                }

                // For Word docs or other formats we can't preview easily
                return (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-paper rounded-xl border border-line border-dashed">
                    <div className="w-16 h-16 bg-surface text-accent rounded-2xl flex items-center justify-center mb-4">
                      <Eye size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-ink">Preview Not Available</h3>
                    <p className="text-sm text-muted mt-2 text-center max-w-md px-6">
                      This file format ({extension?.toUpperCase() || 'Unknown'}) cannot be previewed directly in the browser. 
                      Please download the file to view its contents.
                    </p>
                    <div className="flex items-center gap-4 mt-6">
                      <a 
                        href={url} 
                        download 
                        className="px-6 py-3 bg-accent text-white rounded-xl font-bold text-sm shadow-lg shadow-accent/20 hover:bg-accent/90 transition-all"
                      >
                        Download Document
                      </a>
                      <a 
                        href={url} 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-3 bg-surface text-ink border border-line rounded-xl font-bold text-sm hover:bg-surface/80 transition-all"
                      >
                        Open in New Tab
                      </a>
                    </div>
                  </div>
                );
              })()}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
