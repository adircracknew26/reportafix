pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    stages {
        stage('Detectar ambiente') {
            steps {
                script {
                    def rawBranch = env.BRANCH_NAME ?: env.GIT_BRANCH ?: ''
                    def branch = rawBranch.replaceFirst('^origin/', '')

                    if (branch == 'prod') {
                        env.APP_ENV = 'prod'
                        env.ENV_CRED_ID = 'pro1-prod-env'
                        env.API_HEALTH_PATH = '/pro-1-api/health'
                    } else if (branch == 'test') {
                        env.APP_ENV = 'test'
                        env.ENV_CRED_ID = 'pro1-test-env'
                        env.API_HEALTH_PATH = '/test/pro-1-api/health'
                    } else {
                        error("Rama '${branch}' no autorizada para despliegue. Usa 'test' o 'prod'.")
                    }

                    echo "Desplegando ReportaFix en ambiente: ${env.APP_ENV} (credencial: ${env.ENV_CRED_ID})"
                }
            }
        }

        stage('Validar infraestructura Docker') {
            steps {
                sh '''
                    docker --version
                    docker compose version
                '''
            }
        }

        stage('Build y Despliegue con Docker Compose') {
            steps {
                withCredentials([file(credentialsId: "${env.ENV_CRED_ID}", variable: 'JENKINS_ENV_FILE')]) {
                    sh '''
                        cp "$JENKINS_ENV_FILE" .env
                        chmod 600 .env

                        # Verifica que la red externa definida en .env exista en el EC2
                        DOCKER_NET=$(grep -E '^DOCKER_NETWORK=' .env | cut -d '=' -f2- | tr -d '\r')
                        DOCKER_NET=${DOCKER_NET:-integradora_net}
                        if ! docker network inspect "$DOCKER_NET" >/dev/null 2>&1; then
                            echo "ERROR: La red Docker '$DOCKER_NET' no existe en el EC2."
                            exit 1
                        fi

                        docker compose -p "reportafix-${APP_ENV}" --env-file .env up -d --build --remove-orphans
                    '''
                }
            }
        }

        stage('Verificación de salud (Smoke Test)') {
            steps {
                sh '''
                    CONTAINER="pro1-${APP_ENV}-backend"
                    echo "Esperando respuesta de ${CONTAINER}${API_HEALTH_PATH}..."
                    for i in $(seq 1 15); do
                        if docker exec "$CONTAINER" node -e "fetch('http://127.0.0.1:4001${API_HEALTH_PATH}').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"; then
                            echo "Backend saludable en ambiente ${APP_ENV}"
                            exit 0
                        fi
                        sleep 2
                    done
                    echo "ERROR: El backend no respondió al healthcheck"
                    docker logs --tail 50 "$CONTAINER"
                    exit 1
                '''
            }
        }
    }

    post {
        always {
            sh 'rm -f .env || true'
            sh 'docker image prune -f || true'
        }
        success {
            echo "Despliegue de ReportaFix (${env.APP_ENV}) completado correctamente."
        }
        failure {
            echo "Falló el despliegue de ReportaFix (${env.APP_ENV}). Revisa los logs anteriores."
        }
    }
}
