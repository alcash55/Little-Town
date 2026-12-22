import PageLayout from '../../../layout/PageLayout/PageLayout';
import { useLoginModal } from '../../LoginModal/useLoginModal';
import { HomeCompetitionBanner } from './HomeCompetitionBanner';
import { HomeFeatures } from './HomeFeatures';
import { HomeFooter } from './HomeFooter';
import { HomeHero } from './HomeHero';

export function Home(): React.JSX.Element {
  const { user, openLogin } = useLoginModal();
  const loggedIn = Boolean(user);
  return (
    <PageLayout maxWidth="full">
      <HomeHero loggedIn={loggedIn} onLogin={openLogin} />
      <HomeCompetitionBanner />
      <HomeFeatures loggedIn={loggedIn} onLogin={openLogin} />
      <HomeFooter />
    </PageLayout>
  );
}
export default Home;
