import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import LandingPage from '@/pages/LandingPage';

const Index = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'farmer') navigate('/dashboard', { replace: true });
      else if (user.role === 'officer') navigate('/officer', { replace: true });
      else if (user.role === 'rsk') navigate('/rsk', { replace: true });
      else if (user.role === 'judge') navigate('/judge', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  if (isAuthenticated) {
    return null; // redirect handled by useEffect
  }

  return <LandingPage />;
};

export default Index;
