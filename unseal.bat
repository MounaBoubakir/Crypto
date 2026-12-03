 @echo off
timeout /t 5
docker exec vault-prod vault operator unseal -address=http://127.0.0.1:8200/ j6gqLh+HTW+8riq262JhrochaDICsL9/A3mbKA8lJTQ=
echo Vault unsealed!