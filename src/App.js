import React from 'react'
import HomePage from "./components/HomePage/HomePage"
import Resume from "./components/Resume/Resume"
import Projects from "./components/Projects/Projects"
import Blog from "./components/Blog/Blog"
import BlogPost from "./components/Blog/BlogPost"
import Bookshelf from "./components/Bookshelf/Bookshelf"
import Photos from "./components/Photos/Photos"
import "./App.css"

import {
  HashRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom";

function App() {
  return (
    <div className="website">
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <HashRouter>
        <div className="header-placeholder"></div>
        <div className="Wrapper">
          <div className="NavContainer">
            {/*<Link to="/Projects" className="NavButton">Projects</Link>*/}
            <Link to="/Bookshelf" className="NavButton">Bookshelf</Link>
            <Link to="/Photos" className="NavButton">Photos</Link>
            <Link to="/Blog" className="NavButton">Blog</Link>
          </div>
          <div className="Logo">
            <Link to="/Home" className="NavButton">Kyle Pu</Link>
          </div>

          <hr></hr>
        </div>

        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/Home" element={<HomePage />} />
          <Route path="/Resume" element={<Resume />} />
          {/*<Route path="/Projects" element={<Projects />} />*/}
          <Route path="/Bookshelf" element={<Bookshelf />} />
          <Route path="/Photos" element={<Photos />} />
          <Route path="/Blog" element={<Blog />} />
          <Route path="/Blog/:slug" element={<BlogPost />} />
          {/*<Route path="/Summer22_secretpassword" element={<Summer22 />} />*/}
        </Routes>
      </HashRouter>
    </div>
  );
}

export default App;
