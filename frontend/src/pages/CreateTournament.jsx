import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { addDays, todayISO } from '../utils';
import { PageHeader, Card } from '../components/common';
import TournamentForm from '../components/TournamentForm';

export default function CreateTournament() {
  const navigate = useNavigate();
  const initial = { name: '', category: '', description: '', reg_start: todayISO(), reg_end: addDays(14), max_teams: 8, status: 'registration_open' };

  const create = async (body) => {
    const { tournament } = await api('/tournaments', { method: 'POST', body });
    navigate(`/tournaments/${tournament.id}`);
  };

  return (
    <div>
      <PageHeader title="Create tournament" subtitle="Set the basics. You can register teams right after." />
      <Card className="max-w-2xl"><TournamentForm initial={initial} onSubmit={create} submitLabel="Create tournament" /></Card>
    </div>
  );
}
