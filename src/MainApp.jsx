import { useState } from 'react';
import App from './App.jsx';
import Login from './login.jsx';
import {useIsMobile} from "./useIsMobile.js"; 
import MobileApp from "./MobileApp/MobileApp.jsx";
import { ArendeTyperProvider } from './Helpers/ArendeTyperContext.jsx';
import { TillbehorCatalogProvider } from './Helpers/TillbehorCatalogContext.jsx';

function MainApp() {
    console.log("Anything")
  const [user, setUser] = useState(null);
  const isMobile = useIsMobile();

  // Handle login and set user
  function handleLogin(userid, userName) {
    setUser({ id: userid, name: userName });
  }

  return (
    <ArendeTyperProvider>
      <TillbehorCatalogProvider>
        {!user ? (
          <Login onLogin={handleLogin} />
        ) : (
          isMobile ?
          <MobileApp user = {user} /> :
          <App user = {user} />
        )}
      </TillbehorCatalogProvider>
    </ArendeTyperProvider>
  );
}

export default MainApp;
