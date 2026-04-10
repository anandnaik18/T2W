import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Pipeline from './components/Pipeline';
import Jobs from './components/Jobs';
import Clients from './components/Clients';
import Team from './components/Team';
import LoginPage from './components/LoginPage';
import { TalentModal } from './components/modals/TalentModal';
import { JobModal } from './components/modals/JobModal';
import { ClientModal } from './components/modals/ClientModal';
import { UserModal } from './components/modals/UserModal';
import { EventModal } from './components/modals/EventModal';
import ErrorBoundary from './components/ErrorBoundary';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './firebase';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState('insights');
  const [jobFilter, setJobFilter] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [showNewTalentModal, setShowNewTalentModal] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<any>(null);
  const [showNewJobModal, setShowNewJobModal] = useState(false);
  const [editingJob, setEditingJob] = useState<any>(null);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<any>(null);
  const [jobModalTab, setJobModalTab] = useState<'general' | 'details'>('general');
  const [jobModalReadOnly, setJobModalReadOnly] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showNewUserModal, setShowNewUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [talentModalTab, setTalentModalTab] = useState<'general' | 'evaluation' | 'resume'>('general');
  const [talentModalReadOnly, setTalentModalReadOnly] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-16 h-16 border-4 border-[#00C18E]/10 border-t-[#00C18E] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'insights':
        return (
          <Dashboard 
            onOpenNewJob={() => setShowNewJobModal(true)} 
            onOpenNewTalent={() => {
              setEditingCandidate(null);
              setTalentModalTab('general');
              setTalentModalReadOnly(false);
              setShowNewTalentModal(true);
            }}
            onGoToTeam={() => setActiveTab('team')}
            onAddEvent={() => setShowEventModal(true)}
          />
        );
      case 'pipeline':
        return <Pipeline 
          onOpenNewTalent={() => {
            setEditingCandidate(null);
            setTalentModalTab('general');
            setTalentModalReadOnly(false);
            setShowNewTalentModal(true);
          }} 
          onEditCandidate={(candidate) => {
            setEditingCandidate(candidate);
            setTalentModalTab('general');
            setTalentModalReadOnly(false);
            setShowNewTalentModal(true);
          }}
          initialJobFilter={jobFilter}
          selectedJob={selectedJob}
          onClearFilter={() => {
            setJobFilter(null);
            setSelectedJob(null);
          }}
        />;
      case 'jobs':
        return <Jobs 
          onOpenNewJob={() => {
            setEditingJob(null);
            setJobModalTab('general');
            setShowNewJobModal(true);
          }} 
          onEditJob={(job) => {
            setEditingJob(job);
            setJobModalTab('general');
            setJobModalReadOnly(false);
            setShowNewJobModal(true);
          }}
          onViewJD={(job) => {
            setEditingJob(job);
            setJobModalTab('details');
            setJobModalReadOnly(true);
            setShowNewJobModal(true);
          }}
          onViewApplicants={(job) => {
            setJobFilter(job.id);
            setSelectedJob(job);
            setActiveTab('pipeline');
          }}
        />;
      case 'clients':
        return <Clients 
          onAddClient={() => {
            setEditingClient(null);
            setShowNewClientModal(true);
          }} 
          onEditClient={(client) => {
            setEditingClient(client);
            setShowNewClientModal(true);
          }}
        />;
      case 'team':
        return <Team 
          onAddMember={() => {
            setEditingUser(null);
            setShowNewUserModal(true);
          }} 
          onEditMember={(user) => {
            setEditingUser(user);
            setShowNewUserModal(true);
          }}
        />;
      default:
        return (
          <Dashboard 
            onOpenNewJob={() => setShowNewJobModal(true)} 
            onOpenNewTalent={() => {
              setEditingCandidate(null);
              setTalentModalTab('general');
              setTalentModalReadOnly(false);
              setShowNewTalentModal(true);
            }}
            onGoToTeam={() => setActiveTab('team')}
            onAddEvent={() => setShowEventModal(true)}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
      <Layout 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user}
        onLogout={handleLogout}
      >
        {renderContent()}
        
        <TalentModal 
          isOpen={showNewTalentModal} 
          onClose={() => {
            setShowNewTalentModal(false);
            setEditingCandidate(null);
            setTalentModalTab('general');
            setTalentModalReadOnly(false);
          }} 
          onSuccess={() => {
            if (!editingCandidate) {
              setActiveTab('pipeline');
            }
          }}
          candidate={editingCandidate}
          initialTab={talentModalTab}
          readOnly={talentModalReadOnly}
        />
        
        <JobModal 
          isOpen={showNewJobModal} 
          onClose={() => {
            setShowNewJobModal(false);
            setEditingJob(null);
            setJobModalTab('general');
            setJobModalReadOnly(false);
          }} 
          job={editingJob}
          initialTab={jobModalTab}
          readOnly={jobModalReadOnly}
        />

        <ClientModal 
          isOpen={showNewClientModal} 
          onClose={() => {
            setShowNewClientModal(false);
            setEditingClient(null);
          }} 
          client={editingClient}
        />

        <UserModal 
          isOpen={showNewUserModal} 
          onClose={() => {
            setShowNewUserModal(false);
            setEditingUser(null);
          }} 
          user={editingUser}
        />

        <EventModal 
          isOpen={showEventModal}
          onClose={() => setShowEventModal(false)}
        />
      </Layout>
    </ErrorBoundary>
  );
}
