import AdminMembers from './pages/AdminMembers';
import Events from './pages/Events';
import FamilyTree from './pages/FamilyTree';
import Home from './pages/Home';
import MarketSquare from './pages/MarketSquare';
import Members from './pages/Members';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import Stories from './pages/Stories';
import FamilyBookEditor from './pages/FamilyBookEditor';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AdminMembers": AdminMembers,
    "Events": Events,
    "FamilyTree": FamilyTree,
    "Home": Home,
    "MarketSquare": MarketSquare,
    "Members": Members,
    "Messages": Messages,
    "Profile": Profile,
    "Stories": Stories,
    "FamilyBookEditor": FamilyBookEditor,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};