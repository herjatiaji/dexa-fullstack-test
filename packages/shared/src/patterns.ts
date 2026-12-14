export const SERVICE_TOKENS = {
  AUTH_SERVICE: 'AUTH_SERVICE',
  EMPLOYEE_SERVICE: 'EMPLOYEE_SERVICE',
  ATTENDANCE_SERVICE: 'ATTENDANCE_SERVICE',
} as const;

export const AUTH_PATTERNS = {
  LOGIN: { cmd: 'auth.login' },
  REGISTER_USER: { cmd: 'auth.register_user' },
  VERIFY_TOKEN: { cmd: 'auth.verify_token' },
  GET_USER: { cmd: 'auth.get_user' },
  CHANGE_PASSWORD: { cmd: 'auth.change_password' },
  UPDATE_USER_STATUS: { cmd: 'auth.update_user_status' },
  DELETE_USER_BY_EMPLOYEE: { cmd: 'auth.delete_user_by_employee' },
  HEALTH: { cmd: 'auth.health' },
} as const;

export const EMPLOYEE_PATTERNS = {
  FIND_ALL: { cmd: 'employee.find_all' },
  FIND_BY_ID: { cmd: 'employee.find_by_id' },
  CREATE: { cmd: 'employee.create' },
  UPDATE: { cmd: 'employee.update' },
  DELETE: { cmd: 'employee.delete' },
  HARD_DELETE: { cmd: 'employee.hard_delete' },
  STATS: { cmd: 'employee.stats' },
  LIST_DEPARTMENTS: { cmd: 'department.find_all' },
  CREATE_DEPARTMENT: { cmd: 'department.create' },
  HEALTH: { cmd: 'employee.health' },
} as const;

export const ATTENDANCE_PATTERNS = {
  CHECK_IN: { cmd: 'attendance.check_in' },
  CHECK_OUT: { cmd: 'attendance.check_out' },
  GET_TODAY: { cmd: 'attendance.get_today' },
  MY_HISTORY: { cmd: 'attendance.my_history' },
  FIND_ALL: { cmd: 'attendance.find_all' },
  FIND_BY_ID: { cmd: 'attendance.find_by_id' },
  DASHBOARD: { cmd: 'attendance.dashboard' },
  EXPORT: { cmd: 'attendance.export' },
  GET_SETTINGS: { cmd: 'attendance.get_settings' },
  UPDATE_SETTINGS: { cmd: 'attendance.update_settings' },
  SYNC_EMPLOYEE: 'employee.updated',
  HEALTH: { cmd: 'attendance.health' },
} as const;
