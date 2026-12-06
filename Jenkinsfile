// FlowDo CI/CD — Jenkins
// Original repo: cloned → docker build → pushed to DockerHub → docker compose.
// This version: test → build → push to ECR → deploy to ECS Fargate.
// Required Jenkins credentials:  aws-creds (AWS access key / secret)
// Required parameters:          AWS_REGION, ECS_CLUSTER, ECS_SERVICE
pipeline {
    agent any
    environment {
        AWS_REGION  = 'ap-south-1'
        ECR_REPO    = 'flowdo'
        IMAGE_TAG   = "${env.BUILD_NUMBER}"
    }
    stages {
        stage('Checkout') {
            steps { checkout scm }
        }
        stage('Install & Test') {
            steps {
                sh 'npm ci'
                sh 'npm test'
            }
        }
        stage('Build & Push to ECR') {
            steps {
                withCredentials([aws(accessKeyVariable: 'AWS_ACCESS_KEY_ID',
                                     secretKeyVariable: 'AWS_SECRET_ACCESS_KEY',
                                     credentialsId: 'aws-creds')]) {
                    script {
                        def account = sh(script: "aws sts get-caller-identity --query Account --output text", returnStdout: true).trim()
                        env.ECR_URL = "${account}.dkr.ecr.${env.AWS_REGION}.amazonaws.com/${env.ECR_REPO}"
                    }
                    sh '''
                        aws ecr get-login-password --region $AWS_REGION \
                          | docker login --username AWS --password-stdin $ECR_URL
                        docker build -t $ECR_REPO:$IMAGE_TAG .
                        docker tag $ECR_REPO:$IMAGE_TAG $ECR_URL:$IMAGE_TAG
                        docker push $ECR_URL:$IMAGE_TAG
                    '''
                }
            }
        }
        stage('Deploy to ECS') {
            steps {
                withCredentials([aws(accessKeyVariable: 'AWS_ACCESS_KEY_ID',
                                     secretKeyVariable: 'AWS_SECRET_ACCESS_KEY',
                                     credentialsId: 'aws-creds')]) {
                    sh '''
                        aws ecs update-service --cluster $ECS_CLUSTER --service $ECS_SERVICE \
                          --force-new-deployment --region $AWS_REGION
                    '''
                }
            }
        }
    }
}
