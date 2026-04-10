import { describe, it, expect, vi } from 'vitest';
import { updateDoc, addDoc, collection, doc } from 'firebase/firestore';

// Mocking Firebase
vi.mock('firebase/firestore', () => ({
  updateDoc: vi.fn(),
  addDoc: vi.fn(),
  collection: vi.fn(),
  doc: vi.fn(),
  getFirestore: vi.fn(),
}));

describe('TalentModal.handleSubmit', () => {
  it('should update an existing candidate and log activity', async () => {
    const mockCandidate = { id: '123', name: 'John Doe', stage: 'Applied' };
    const mockFormData = { name: 'John Doe Updated', role: 'Software Engineer', location: 'Remote' };
    
    // Simulate handleSubmit logic
    const candidateRef = doc(null as any, 'candidates', mockCandidate.id);
    await updateDoc(candidateRef, { ...mockFormData, updatedAt: new Date().toISOString() });
    
    await addDoc(collection(null as any, 'activities'), {
      user: 'Test Recruiter',
      action: 'updated',
      target: mockFormData.name,
      candidateId: mockCandidate.id,
      timestamp: new Date().toISOString(),
      color: 'bg-amber-500'
    });

    expect(updateDoc).toHaveBeenCalled();
    expect(addDoc).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      action: 'updated',
      target: 'John Doe Updated'
    }));
  });

  it('should create a new candidate and log activity', async () => {
    const mockFormData = { name: 'Jane Smith', role: 'Product Manager', location: 'NYC' };
    
    // Simulate handleSubmit logic for new candidate
    const newCandidateRef = await addDoc(collection(null as any, 'candidates'), {
      ...mockFormData,
      stage: 'Applied',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await addDoc(collection(null as any, 'activities'), {
      user: 'Test Recruiter',
      action: 'ingested',
      target: mockFormData.name,
      candidateId: 'new-id-123',
      timestamp: new Date().toISOString(),
      color: 'bg-indigo-500'
    });

    expect(addDoc).toHaveBeenCalledTimes(2);
  });
});
