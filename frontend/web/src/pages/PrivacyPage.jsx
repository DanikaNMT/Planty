import { useEffect } from 'react';
import { Brand, Link } from '../components/ui.jsx';

const EMAIL = 'planty@arnodece.com';

/** Open to everyone. Keep it in step with what the backend really stores. */
export function PrivacyPage() {
  useEffect(() => { document.title = 'Privacy | Planty'; }, []);
  return (
    <>
      <header className="auth-bar"><Brand /></header>
      <main className="page text-page">
        <h1>Privacy</h1>
        <p className="muted">Last changed on 24 December 2026</p>
        <p>Planty is a personal project by Arno Deceuninck in Antwerp, Belgium. It has no ads and no trackers, and your data is not sold or used for anything other than running Planty.</p>

        <h2>What is stored</h2>
        <ul>
          <li><b>Your account:</b> your name, your email address and a scrambled version of your password that can't be turned back.</li>
          <li><b>If you log in with Google:</b> your name, your email address and the number Google uses for your account. Nothing else is requested, and Planty can't see your mail, contacts or files.</li>
          <li><b>Your plants:</b> the plants, species, locations, notes and pictures you add, and when each plant was watered or fed and by whom.</li>
          <li><b>What you share:</b> with whom, and what they are allowed to do.</li>
          <li><b>Technical logs:</b> IP addresses and visited pages, to keep the site working and safe.</li>
        </ul>

        <h2>Who can see it</h2>
        <ul>
          <li>People you share plants with see those plants and their history. They also see your name and email address, and you see theirs.</li>
          <li>Someone who knows your email address can find out that you have an account and see your name, because that is how sharing works.</li>
          <li>Pictures have a long address that can't be guessed. Anyone you give that address to can open the picture.</li>
          <li>Arno runs the server and can technically access the data.</li>
        </ul>

        <h2>Where it is kept</h2>
        <p>On a server at Arno's home in Belgium. Traffic passes through Cloudflare, which protects the site and also sees your IP address.</p>

        <h2>In your browser</h2>
        <p>Your browser remembers that you are logged in, and the plants you picked on the front page until you have an account. Logging in with Google also uses two cookies that last up to ten minutes. There are no other cookies from Planty.</p>

        <h2>Your choices</h2>
        <p>Your data stays until it is deleted. You can change your details and stop sharing yourself. To get a copy of your data or delete a plant, a picture or your whole account, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Deleted data can remain in a backup for a while. If something isn't handled well, you can also complain to the Belgian Data Protection Authority.</p>
        <p><Link to="/">Back to Planty</Link></p>
      </main>
    </>
  );
}
