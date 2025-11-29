FROM mongo:7.0

# Environment variables will be set by Render
# MONGO_INITDB_ROOT_USERNAME - set via Render env vars
# MONGO_INITDB_ROOT_PASSWORD - set via Render env vars  
# MONGO_INITDB_DATABASE - set via Render env vars

# Expose MongoDB port
EXPOSE 27017

# Use default MongoDB entrypoint with bind_ip_all for Render
CMD ["mongod", "--bind_ip_all"]

