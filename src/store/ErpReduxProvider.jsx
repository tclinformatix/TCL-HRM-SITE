'use client'

import { Provider } from 'react-redux'
import { erpStore } from './erpStore'
import './modules/erp'

const ErpReduxProvider = ({ children }) => {
  return <Provider store={erpStore}>{children}</Provider>
}

export default ErpReduxProvider
