import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, deleteDoc, limit, getCountFromServer } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile } from '../types';

export function useTeam(initialLimit = 10) {
  const [team, setTeam] = useState<UserProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limitCount, setLimitCount] = useState(initialLimit);

  useEffect(() => {
    // Limit fetch to save costs
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(limitCount));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() })) as UserProfile[];
      setTeam(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users');
      setError(err.message);
      setLoading(false);
    });

    // Get total count for pagination UI without fetching all docs
    getCountFromServer(collection(db, 'users')).then(snapshot => {
      setTotalCount(snapshot.data().count);
    }).catch(err => {
      console.error('Error fetching team count:', err);
    });

    return () => unsubscribe();
  }, [limitCount]);

  const loadMore = () => setLimitCount(prev => prev + 10);

  const deleteMember = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${id}`);
    }
  };

  const updateMember = async (id: string, data: Partial<UserProfile>) => {
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'users', id), { ...data, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${id}`);
    }
  };

  return { team, totalCount, loading, error, deleteMember, updateMember, loadMore, limitCount };
}
