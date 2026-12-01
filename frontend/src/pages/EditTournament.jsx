import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useFetch } from '../hooks';
import { PageHeader, Card, Spinner, LoadError, Notice } from '../components/common';
import TournamentForm from '../components/TournamentForm';

export default function EditTournament() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useFetch(`/tournaments/${id}`);

  if (loading && !data) return <Spinner />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  const t = data.tournament;

  const save = async (body) => {
    await api(`/tournaments/${id}`, { method: 'PATCH', body });
    navigate(`/tournaments/${id}`);
  };

  const locked = !['upcoming', 'registration_open'].includes(t.status);

  return (
    <div>
      <PageHeader title="Edit tournament" subtitle={t.name} />
      {locked ? (
        <div className="max-w-2xl space-y-4">
          <Notice tone="amber" title="This tournament can no longer be edited">It has already started, so its details are locked.</Notice>
          <Link to={`/tournaments/${id}`} className="inline-block text-sm font-medium text-electric-400 hover:underline">← Back to tournament</Link>
        </div>
      ) : (
        <Card className="max-w-2xl">
          <TournamentForm initial={t} minTeams={t.team_count} onSubmit={save} submitLabel="Save changes" />
        </Card>
      )}
    </div>
  );
}
