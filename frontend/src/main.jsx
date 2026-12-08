import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { store } from './store'
import { logout } from './store/authSlice'
import '@fontsource-variable/schibsted-grotesk'
import './index.css'

// The API client fires this when a token expires.
window.addEventListener('ss:logout', () => store.dispatch(logout()))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
)
