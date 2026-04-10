import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, limit, getCountFromServer, where, QueryConstraint, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Activity, UserProfile } from '../types';

export function useDashboard() {
  const [counts, setCounts] = useState({
    talent: 0,
    active: 0,
    roles: 0,
    hired: 0,
    openJobs: 0,
    closedJobs: 0,
    holdJobs: 0,
    team: 0
  });
  const [activities, setActivities] = useState<Activity[]>([]);
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const candidatesCol = collection(db, 'candidates');
        const jobsCol = collection(db, 'jobs');
        const usersCol = collection(db, 'users');

        const [
          totalTalent,
          hiredTalent,
          activeTalent,
          openJobs,
          closedJobs,
          holdJobs,
          totalTeam
        ] = await Promise.all([
          getCountFromServer(candidatesCol),
          getCountFromServer(query(candidatesCol, where('stage', '==', 'Hired'))),
          getCountFromServer(query(candidatesCol, where('stage', 'not-in', ['Hired', 'Rejected']))),
          getCountFromServer(query(jobsCol, where('status', '==', 'Open'))),
          getCountFromServer(query(jobsCol, where('status', '==', 'Closed'))),
          getCountFromServer(query(jobsCol, where('status', '==', 'On Hold'))),
          getCountFromServer(usersCol)
        ]);

        setCounts({
          talent: totalTalent.data().count,
          hired: hiredTalent.data().count,
          active: activeTalent.data().count,
          roles: openJobs.data().count,
          openJobs: openJobs.data().count,
          closedJobs: closedJobs.data().count,
          holdJobs: holdJobs.data().count,
          team: totalTeam.data().count
        });
      } catch (err) {
        console.error('Error fetching dashboard counts:', err);
      }
    };

    fetchCounts();

    // Still use limited snapshots for real-time list updates
    const unsubTeam = onSnapshot(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(5)), (snapshot) => {
      const users = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() })) as UserProfile[];
      setTeamMembers(users);
    }, (err) => {
      console.error('Dashboard Team Error:', err);
    });

    const activityConstraints: QueryConstraint[] = [orderBy('timestamp', 'desc'), limit(5)];
    
    const q = query(collection(db, 'activities'), ...activityConstraints);
    const unsubActivities = onSnapshot(q, (snap) => {
      setActivities(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Activity[]);
      setLoading(false);
    }, (err) => {
      console.error('Dashboard Activities Error:', err);
      setLoading(false);
    });

    // Trend data - calculate from actual data
    const fetchChartData = async () => {
      try {
        const candidatesCol = collection(db, 'candidates');
        const snapshot = await getDocs(candidatesCol);
        const candidates = snapshot.docs.map(doc => doc.data());
        
        if (candidates.length === 0) {
          setChartData([]);
          return;
        }

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        // Group by month
        const monthlyData: Record<string, any> = {};
        
        candidates.forEach(c => {
          if (c.createdAt) {
            const date = new Date(c.createdAt);
            const monthName = months[date.getMonth()];
            
            if (!monthlyData[monthName]) {
              monthlyData[monthName] = { name: monthName, hires: 0, interviews: 0, rejects: 0 };
            }
            
            if (c.stage === 'Hired') monthlyData[monthName].hires++;
            else if (c.stage === 'Interview') monthlyData[monthName].interviews++;
            else if (c.stage === 'Rejected') monthlyData[monthName].rejects++;
          }
        });

        // Convert to array and sort by month order
        const sortedData = months
          .filter(m => {
            const data = monthlyData[m];
            return data && (data.hires > 0 || data.interviews > 0 || data.rejects > 0);
          })
          .map(m => monthlyData[m]);

        setChartData(sortedData);
      } catch (err) {
        console.error('Error fetching chart data:', err);
        setChartData([]);
      }
    };

    fetchChartData();

    return () => {
      unsubTeam();
      unsubActivities();
    };
  }, []);

  return { counts, activities, teamMembers, chartData, loading };
}
