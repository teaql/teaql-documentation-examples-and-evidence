"""Test setup only. Business fixtures and writes always use generated native APIs."""
import sqlite3,sys
with sqlite3.connect(sys.argv[1]) as db:
 if sys.argv[2]=='install':db.execute("CREATE TRIGGER stock_test_abort BEFORE INSERT ON stock_reservation_data BEGIN SELECT RAISE(ABORT,'STOCK_RESERVATION_TEST_ABORT'); END")
 elif sys.argv[2]=='remove':db.execute('DROP TRIGGER stock_test_abort')
 else:raise ValueError('Unknown fault operation')
