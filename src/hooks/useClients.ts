import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc, where, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Client } from '../types';

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'clients'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Client[];
      setClients(data);
      setLoading(false);
    }, (err) => {
      setError(err.message);
      setLoading(false);
      try {
        handleFirestoreError(err, OperationType.LIST, 'clients');
      } catch (e) {
        // Re-throw so it can be caught by ErrorBoundary if possible, 
        // or at least reported to the system
        console.error('Firestore error caught in hook:', e);
      }
    });

    return () => unsubscribe();
  }, []);

  const deleteClient = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'clients', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `clients/${id}`);
    }
  };

  return { clients, loading, error, deleteClient };
}
