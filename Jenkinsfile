pipeline {
    agent any

    environment {
        COMPOSE_FILE = 'docker-compose.yml'
    }

    stages {
        stage('Detectar ambiente') {
            steps {
                script {
                    def rawBranch = env.BRANCH_NAME ?: env.GIT_BRANCH ?: ''
                    def branch = rawBranch.replaceFirst('^origin/', '')

                    if (branch == 'prod') {
                        env.APP_ENV = 'prod'
                        env.COMPOSE_PROJECT_NAME = 'reportafix-prod'
                        env.ENV_CRED_ID = 'pro1-prod-env'
                    } else if (branch == 'test') {
                        env.APP_ENV = 'test'
                        env.COMPOSE_PROJECT_NAME = 'reportafix-test'
                        env.ENV_CRED_ID = 'pro1-test-env'
                    } else {
                        error("Rama '${branch}' no autorizada para despliegue. Usa 'test' o 'prod'.")
                    }

                    echo "Proyecto: ${env.COMPOSE_PROJECT_NAME} | Credencial: ${env.ENV_CRED_ID}"
                }
            }
        }

        stage('Detener servicios') {
            steps {
                echo 'Deteniendo contenedores...'
                withCredentials([file(credentialsId: "${env.ENV_CRED_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} down --remove-orphans
                    '''
                }
            }
        }

        stage('Eliminar imagenes') {
            steps {
                echo 'Eliminando imágenes anteriores...'
                withCredentials([file(credentialsId: "${env.ENV_CRED_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        IMAGES=$(docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} config --images | sort -u)

                        for IMAGE in $IMAGES; do
                            echo "Eliminando imagen: $IMAGE"
                            docker rmi "$IMAGE" || true
                        done
                    '''
                }
            }
        }

        stage('Construir proyecto') {
            steps {
                echo 'Construyendo nuevas imágenes...'
                withCredentials([file(credentialsId: "${env.ENV_CRED_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} build --no-cache
                    '''
                }
            }
        }

        stage('Levantar servicios') {
            steps {
                echo 'Levantando contenedores...'
                withCredentials([file(credentialsId: "${env.ENV_CRED_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} up -d --remove-orphans
                    '''
                }
            }
        }
    }

    post {
        success {
            echo "Ejecución del pipeline (${env.COMPOSE_PROJECT_NAME}) finalizada correctamente"
        }

        failure {
            echo "Error durante la ejecución del pipeline (${env.COMPOSE_PROJECT_NAME})"
        }
    }
}
