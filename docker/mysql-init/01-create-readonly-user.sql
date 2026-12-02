-- 로컬 개발 DB 전용 읽기 전용 계정. Claude Code의 MySQL MCP(db-reviewer 에이전트)가 쓴다 (#76)
-- 스키마 확인과 EXPLAIN만 하므로 SELECT 권한만 준다. 운영 DB에는 만들지 않는다.
--
-- compose가 DB 볼륨을 처음 만들 때 자동으로 실행된다. 이미 볼륨이 있으면 한 번 직접 실행한다:
--   docker compose exec -T mysql mysql -uroot -ppokeletter-root < docker/mysql-init/01-create-readonly-user.sql
CREATE USER IF NOT EXISTS 'pokeletter_ro'@'%' IDENTIFIED BY 'pokeletter-ro';
GRANT SELECT, SHOW VIEW ON pokeletter.* TO 'pokeletter_ro'@'%';
