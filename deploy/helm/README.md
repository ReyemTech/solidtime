# Helm chart

Release tags `vX.Y.Z` publish `oci://ghcr.io/reyemtech/charts/solidtime` at chart version `X.Y.Z`, using the image with the same tag. Configure Argo CD with that OCI repository, chart `solidtime`, and target revision `X.Y.Z`.

Create a Kubernetes Secret named `solidtime` containing production application configuration, or enable `externalSecret` and provide the ClusterSecretStore and path. Configure database, Redis, application key and URL, mail, and storage for the target environment. Set `persistence.existingClaim` for local uploaded files; multiple pods require a shared volume, or use external object storage. Provide an ingress separately. Database migrations must be run before deployment.

If `IMPORT_QUEUE` or `EXPORT_QUEUE` names a queue, set `worker.command` to listen to those queues and the default queue, for example `php artisan queue:work --queue=imports,exports,default`. Use the actual configured queue names.
