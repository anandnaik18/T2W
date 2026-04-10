import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, deleteDoc, updateDoc, limit, getCountFromServer, where, runTransaction } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Job } from '../types';

export function useJobs(initialLimit = 10) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limitCount, setLimitCount] = useState(initialLimit);

  useEffect(() => {
    // Build query - show all jobs
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'), limit(limitCount));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Job[];
      setJobs(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'jobs');
      setError(err.message);
      setLoading(false);
    });

    // Get total count
    const countQuery = collection(db, 'jobs');

    getCountFromServer(countQuery).then(snapshot => {
      setTotalCount(snapshot.data().count);
    }).catch(err => {
      console.error('Error fetching jobs count:', err);
    });

    return () => unsubscribe();
  }, [limitCount]);

  const loadMore = () => setLimitCount(prev => prev + 10);

  const updateJobStatus = async (id: string, newStatus: Job['status']) => {
    // Optimistic update
    const previousJobs = [...jobs];
    setJobs(prev => prev.map(j => j.id === id ? { ...j, status: newStatus } : j));

    try {
      const docRef = doc(db, 'jobs', id);
      await runTransaction(db, async (transaction) => {
        const jobDoc = await transaction.get(docRef);
        if (!jobDoc.exists()) {
          throw new Error("Job does not exist!");
        }
        transaction.update(docRef, { 
          status: newStatus,
          updatedAt: new Date().toISOString()
        });
      });
    } catch (err) {
      setJobs(previousJobs); // Rollback
      handleFirestoreError(err, OperationType.UPDATE, `jobs/${id}`);
    }
  };

  const updateJobClient = async (id: string, newClient: string) => {
    // Optimistic update
    const previousJobs = [...jobs];
    setJobs(prev => prev.map(j => j.id === id ? { ...j, client: newClient } : j));

    try {
      const docRef = doc(db, 'jobs', id);
      await runTransaction(db, async (transaction) => {
        const jobDoc = await transaction.get(docRef);
        if (!jobDoc.exists()) {
          throw new Error("Job does not exist!");
        }
        transaction.update(docRef, { 
          client: newClient,
          updatedAt: new Date().toISOString()
        });
      });
    } catch (err) {
      setJobs(previousJobs); // Rollback
      handleFirestoreError(err, OperationType.UPDATE, `jobs/${id}`);
    }
  };

  const deleteJob = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'jobs', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `jobs/${id}`);
    }
  };

  return { jobs, totalCount, loading, error, updateJobStatus, updateJobClient, deleteJob, loadMore, limitCount };
}
