import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

const DEFAULT_STAGES = ["Applied", "Screening", "Interview", "Offer", "Hired", "Rejected", "Hold"];

export function usePipelineSettings() {
  const [stages, setStages] = useState<string[]>(DEFAULT_STAGES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const docRef = doc(db, 'settings', 'pipeline');
    
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setStages(data.stages || DEFAULT_STAGES);
      } else {
        // Initialize with defaults if not exists
        setStages(DEFAULT_STAGES);
      }
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'settings/pipeline');
      setError(err.message);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const updateStages = async (newStages: string[]) => {
    try {
      const docRef = doc(db, 'settings', 'pipeline');
      await setDoc(docRef, {
        stages: newStages,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/pipeline');
      throw err;
    }
  };

  return { stages, loading, error, updateStages };
}
