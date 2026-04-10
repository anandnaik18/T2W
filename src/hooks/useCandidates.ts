import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, deleteDoc, updateDoc, increment, limit, getCountFromServer, where, runTransaction } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Candidate } from '../types';

export function useCandidates(initialLimit = 10) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limitCount, setLimitCount] = useState(initialLimit);

  useEffect(() => {
    // Build query - show all candidates
    const q = query(collection(db, 'candidates'), orderBy('createdAt', 'desc'), limit(limitCount));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Candidate[];
      setCandidates(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'candidates');
      setError(err.message);
      setLoading(false);
    });

    // Get total count
    const countQuery = collection(db, 'candidates');

    getCountFromServer(countQuery).then(snapshot => {
      setTotalCount(snapshot.data().count);
    }).catch(err => {
      console.error('Error fetching candidates count:', err);
    });

    return () => unsubscribe();
  }, [limitCount]);

  const loadMore = () => setLimitCount(prev => prev + 10);

  const updateCandidateStage = async (id: string, newStage: Candidate['stage']) => {
    // Optimistic update
    const previousCandidates = [...candidates];
    setCandidates(prev => prev.map(c => c.id === id ? { ...c, stage: newStage } : c));

    try {
      const docRef = doc(db, 'candidates', id);
      await runTransaction(db, async (transaction) => {
        const candidateDoc = await transaction.get(docRef);
        if (!candidateDoc.exists()) {
          throw new Error("Candidate does not exist!");
        }
        transaction.update(docRef, { 
          stage: newStage,
          updatedAt: new Date().toISOString()
        });
      });
    } catch (err) {
      setCandidates(previousCandidates); // Rollback
      handleFirestoreError(err, OperationType.UPDATE, `candidates/${id}`);
    }
  };

  const updateCandidateRecruiter = async (id: string, newRecruiter: string) => {
    // Optimistic update
    const previousCandidates = [...candidates];
    setCandidates(prev => prev.map(c => c.id === id ? { ...c, recruiter: newRecruiter } : c));

    try {
      const docRef = doc(db, 'candidates', id);
      await runTransaction(db, async (transaction) => {
        const candidateDoc = await transaction.get(docRef);
        if (!candidateDoc.exists()) {
          throw new Error("Candidate does not exist!");
        }
        transaction.update(docRef, { 
          recruiter: newRecruiter,
          updatedAt: new Date().toISOString()
        });
      });
    } catch (err) {
      setCandidates(previousCandidates); // Rollback
      handleFirestoreError(err, OperationType.UPDATE, `candidates/${id}`);
    }
  };

  const updateCandidateClient = async (id: string, newClient: string) => {
    // Optimistic update
    const previousCandidates = [...candidates];
    setCandidates(prev => prev.map(c => c.id === id ? { ...c, client: newClient } : c));

    try {
      const docRef = doc(db, 'candidates', id);
      await runTransaction(db, async (transaction) => {
        const candidateDoc = await transaction.get(docRef);
        if (!candidateDoc.exists()) {
          throw new Error("Candidate does not exist!");
        }
        transaction.update(docRef, { 
          client: newClient,
          updatedAt: new Date().toISOString()
        });
      });
    } catch (err) {
      setCandidates(previousCandidates); // Rollback
      handleFirestoreError(err, OperationType.UPDATE, `candidates/${id}`);
    }
  };

  const deleteCandidate = async (id: string) => {
    try {
      const candidateRef = doc(db, 'candidates', id);
      
      await runTransaction(db, async (transaction) => {
        const candidateDoc = await transaction.get(candidateRef);
        if (!candidateDoc.exists()) {
          throw new Error("Candidate does not exist!");
        }
        
        const candidateData = candidateDoc.data() as Candidate;
        
        // Delete candidate
        transaction.delete(candidateRef);
        
        // Update job count if applicable
        if (candidateData.jobId) {
          const jobRef = doc(db, 'jobs', candidateData.jobId);
          const jobDoc = await transaction.get(jobRef);
          if (jobDoc.exists()) {
            transaction.update(jobRef, {
              applicants: increment(-1)
            });
          }
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `candidates/${id}`);
    }
  };

  return { candidates, totalCount, loading, error, updateCandidateStage, updateCandidateRecruiter, updateCandidateClient, deleteCandidate, loadMore, limitCount };
}
